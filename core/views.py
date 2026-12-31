import secrets

from django.db.models import Q
from django.db import transaction
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import StudentVerification, StudentInteraction

from django.core.mail import send_mail
from django.conf import settings

from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import generics, status, permissions
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils import timezone
from .matching import create_pair_features
from .ml.predictor import predict_compatibility

from .models import StudentProfile, Preferences, RoomListing

from .serializers import (
    RegisterSerializer,
    UserSerializer,
    StudentProfileSerializer,
    PreferencesSerializer,
    RoomListingSerializer,
    MatchSerializer,
    StudentVerificationSerializer,
    StudentInteractionSerializer,
    DiscoverStudentSerializer

)

# 1. User Registration Endpoint
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

# 2. User Login Endpoint (Generates Auth Token)
class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        user = authenticate(username=username, password=password)

        if user:
            # Check whether the student's email has been verified
            if not user.profile.is_verified:
                return Response(
                    {
                        'error': 'Please verify your university email before logging in.'
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            token, _ = Token.objects.get_or_create(user=user)

            return Response({
                'token': token.key,
                'user_id': user.id,
                'username': user.username
            }, status=status.HTTP_200_OK)

        return Response(
            {'error': 'Invalid Credentials'},
            status=status.HTTP_400_BAD_REQUEST
        )

class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')

        if not email or not code:
            return Response(
                {'error': 'Email and verification code are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email.lower().strip())
            profile = user.profile
        except User.DoesNotExist:
            return Response(
                {'error': 'No account found with this email.'},
                status=status.HTTP_404_NOT_FOUND
            )
        except StudentProfile.DoesNotExist:
            return Response(
                {'error': 'Student profile not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if profile.is_verified:
            return Response(
                {'message': 'Email is already verified.'},
                status=status.HTTP_200_OK
            )

        # Check that a verification code exists
        if not profile.verification_code:
            return Response(
                {'error': 'No verification code found. Please request a new code.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if the code has expired
        if profile.verification_code_created_at:
            age = timezone.now() - profile.verification_code_created_at

            if age.total_seconds() > 600:  # 10 minutes
                return Response(
                    {'error': 'Verification code has expired. Please request a new code.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

        # Check the code
        if code != profile.verification_code:
            return Response(
                {'error': 'Invalid verification code.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verification successful
        profile.is_verified = True
        profile.verification_code = None
        profile.verification_code_created_at = None
        profile.save()

        return Response(
            {'message': 'Email verified successfully.'},
            status=status.HTTP_200_OK
        )

# 3. User Profile Endpoint (View/Update Logged-in User Info)
class UserProfileView(generics.RetrieveUpdateAPIView):
    queryset = User.objects.none()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user

# 4. Lifestyle Preferences Endpoint
class PreferencesView(generics.RetrieveUpdateAPIView):
    queryset = Preferences.objects.none()
    serializer_class = PreferencesSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        # Automatically creates preferences object for user if none exists
        preferences, _ = Preferences.objects.get_or_create(user=self.request.user)
        return preferences



# 5 Complete student onboarding
class OnboardingView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):

        user = request.user

        # 1. Check that required onboarding information exists
        required_fields = [
            'full_name',
            'age',
            'gender',
            'course',
            'year_of_study',
            'preferred_location',
            'budget_max',
            'cleanliness_level',
            'study_habits',
            'smoking_allowed',
            'guests_allowed',
            'student_id',
            'selfie_with_id',
        ]

        missing_fields = [
            field for field in required_fields
            if not request.data.get(field)
        ]

        if missing_fields:
            return Response(
                {
                    'error': 'Some required onboarding information is missing.',
                    'missing_fields': missing_fields
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Split the full name into first and last names
        full_name = request.data.get('full_name').strip()
        name_parts = full_name.split()

        if len(name_parts) < 2:
            return Response(
                {'error': 'Please provide your first and last name.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        first_name = name_parts[0]
        last_name = ' '.join(name_parts[1:])

        # 3. Prepare profile information
        profile_data = {
            'age': request.data.get('age'),
            'gender': request.data.get('gender'),
            'course': request.data.get('course'),
            'year_of_study': request.data.get('year_of_study'),
            'bio': request.data.get('bio', ''),
        }

        if request.FILES.get('profile_photo'):
            profile_data['profile_photo'] = request.FILES['profile_photo']

        # 4. Prepare roommate preferences
        preferences_data = {
            'preferred_location': request.data.get('preferred_location'),
            'budget_max': request.data.get('budget_max'),
            'cleanliness_level': request.data.get('cleanliness_level'),
            'study_habits': request.data.get('study_habits'),
            'smoking_allowed': request.data.get('smoking_allowed'),
            'guests_allowed': request.data.get('guests_allowed'),
            'noise_level': request.data.get('noise_level', ''),
            'sleep_schedule': request.data.get('sleep_schedule', ''),
            'pets_allowed': request.data.get('pets_allowed') or None,
        }

        # 5. Validate the submitted information
        profile_serializer = StudentProfileSerializer(
            user.profile,
            data=profile_data,
            partial=True
        )

        preferences, _ = Preferences.objects.get_or_create(
            user=user
        )

        preferences_serializer = PreferencesSerializer(
            preferences,
            data=preferences_data,
            partial=True
        )

        verification = StudentVerification.objects.filter(
            user=user
        ).first()

        if verification and verification.status == 'approved':
            return Response(
                {'error': 'Your student identity has already been approved.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        verification_serializer = StudentVerificationSerializer(
            verification,
            data={
                'student_id': request.FILES.get('student_id'),
                'selfie_with_id': request.FILES.get('selfie_with_id'),
            },
            partial=bool(verification)
        )

        if not profile_serializer.is_valid():
            return Response(
                {'profile_errors': profile_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not preferences_serializer.is_valid():
            return Response(
                {'preferences_errors': preferences_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not verification_serializer.is_valid():
            return Response(
                {'verification_errors': verification_serializer.errors},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 6. Save all onboarding information together
        with transaction.atomic():

            user.first_name = first_name
            user.last_name = last_name
            user.save()

            profile_serializer.save()
            preferences_serializer.save()

            if verification:
                verification.status = 'pending'
                verification.reviewed_at = None
                verification.reviewed_by = None
                verification.rejection_reason = ''
                verification.save()

            verification_serializer.save(
                user=user,
                status='pending'
            )

        return Response(
            {
                'message': 'Onboarding completed successfully. Your student identity is pending administrator review.',
                'verification_status': 'pending'
            },
            status=status.HTTP_201_CREATED
        )


# 6. Room Listings Endpoints (List all or Create new)
class RoomListingListCreateView(generics.ListCreateAPIView):
    queryset = RoomListing.objects.filter(
        status='approved',
        is_active=True
    ).order_by('-created_at')

    serializer_class = RoomListingSerializer

    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def perform_create(self, serializer):
        serializer.save(
            owner=self.request.user,
            status='pending',
            is_active=True
        )

# 7. View a logged-in user's own room listings
class MyRoomListingListView(generics.ListAPIView):
    serializer_class = RoomListingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return RoomListing.objects.filter(
            owner=self.request.user
        ).order_by('-created_at')



class RoomListingDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RoomListing.objects.all()
    serializer_class = RoomListingSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        if self.request.user.is_authenticated:
            return RoomListing.objects.filter(
                Q(is_active=True) | Q(owner=self.request.user)
            )

        return RoomListing.objects.filter(is_active=True)

    def perform_update(self, serializer):
        if serializer.instance.owner != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                "You can only edit your own listings."
            )

        serializer.save()

    def perform_destroy(self, instance):
        if instance.owner != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied(
                "You can only delete your own listings."
            )

        instance.delete()


# Discover Students Endpoint
class DiscoverView(generics.ListAPIView):
    serializer_class = DiscoverStudentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        current_user = self.request.user

        # 1. Check that the current student is eligible to use Discover
        if not StudentProfile.objects.filter(
            user=current_user,
            is_verified=True
        ).exists():
            return Preferences.objects.none()

        if not StudentVerification.objects.filter(
            user=current_user,
            status='approved'
        ).exists():
            return Preferences.objects.none()

        # 2. Get the current student's preferences
        try:
            current_preferences = current_user.preferences
        except Preferences.DoesNotExist:
            return Preferences.objects.none()

        # 3. Find students already liked or passed by the current student
        previously_swiped = StudentInteraction.objects.filter(
            student=current_user
        ).values_list('target_student_id', flat=True)

        # 4. Retrieve eligible students with completed profiles
        other_preferences = Preferences.objects.filter(
            user__profile__is_verified=True,
            user__student_verification__status='approved',
            user__profile__age__isnull=False
        ).exclude(
            user=current_user
        ).exclude(
            user_id__in=previously_swiped
        ).select_related(
            'user',
            'user__profile',
            'user__student_verification'
        )

        discover_students = []

        # 5. Calculate compatibility for each student
        for preferences in other_preferences:

            features = create_pair_features(
                current_preferences,
                preferences
            )

            result = predict_compatibility(features)

            preferences.match_score = round(
                result['probability'] * 100
            )

            # Describe the overall ML prediction
            if preferences.match_score >= 60:
                preferences.compatibility = 'Compatible'
            elif preferences.match_score >= 30:
                preferences.compatibility = 'Moderately compatible'
            else:
                preferences.compatibility = 'Low predicted compatibility'

            # 6. Calculate individual preference similarities
            budget_a = float(current_preferences.budget_max)
            budget_b = float(preferences.budget_max)

            largest_budget = max(budget_a, budget_b, 1)

            preferences.compatibility_details = {
                'location': (
                    100 if features['location_same'] else 0
                ),
                'budget': round(
                    max(
                        0,
                        100 - (
                            features['budget_difference']
                            / largest_budget * 100
                        )
                    )
                ),
                'cleanliness': round(
                    max(
                        0,
                        100 - (
                            features['cleanliness_difference'] * 25
                        )
                    )
                ),
                'study_habits': (
                    100 if features['study_habits_same'] else 0
                ),
                'smoking': (
                    100 if features['smoking_same'] else 0
                ),
                'guests': (
                    100 if features['guests_same'] else 0
                )
            }

            discover_students.append(preferences)

        # 7. Rank students by ML compatibility score
        discover_students.sort(
            key=lambda student: (
                -student.match_score,
                student.user.username.lower()
            )
        )

        return discover_students


class MatchesView(generics.ListAPIView):
    serializer_class = MatchSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        current_user = self.request.user

        try:
            current_preferences = current_user.preferences
        except Preferences.DoesNotExist:
            return Preferences.objects.none()

        other_preferences = Preferences.objects.filter(
            user__profile__is_verified=True
        ).exclude(
            user=current_user
        )

        matches = []

        for preferences in other_preferences:

            # Compare the two students' preferences
            features = create_pair_features(
                current_preferences,
                preferences
            )

            # Get the ML prediction
            result = predict_compatibility(features)

            # Convert probability into a percentage
            preferences.match_score = round(
                result["probability"] * 100
            )

            # Store the predicted class as well
            preferences.compatible = result["compatible"]

            matches.append(preferences)

        # Rank students by predicted compatibility probability
        matches.sort(
            key=lambda preferences: (
                -preferences.match_score,
                preferences.user.username.lower()
            )
        )

        return matches

class ResendVerificationCodeView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()

        if not email:
            return Response(
                {'detail': 'Email address is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email__iexact=email)
            profile = user.profile

        except (User.DoesNotExist, StudentProfile.DoesNotExist):
            return Response(
                {'detail': 'If this account exists, a new code will be sent.'},
                status=status.HTTP_200_OK
            )

        if profile.is_verified:
            return Response(
                {'detail': 'This account has already been verified.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Generate a fresh six-digit code
        verification_code = f"{secrets.randbelow(1000000):06d}"

        # Save the new code and its creation time
        profile.verification_code = verification_code
        profile.verification_code_created_at = timezone.now()
        profile.save()

        # Send the verification email
        send_mail(
            subject='Verify your Kejani account',
            message=f"""
Hello {user.first_name},

Your new Kejani verification code is:

{verification_code}

Enter this code in Kejani to verify your account.

This code expires in 10 minutes.

If you did not request this code, please ignore this email.
            """,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )

        return Response(
            {'detail': 'A new verification code has been sent.'},
            status=status.HTTP_200_OK
        )