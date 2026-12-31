from rest_framework import serializers
from django.contrib.auth.models import User
from .models import (
    StudentProfile,
    Preferences,
    RoomListing,
    RoomListingPhoto,
    StudentVerification,
    StudentInteraction
)
import random
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings

# 1. User & Student Profile Serializers

class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            'university',
            'registration_number',
            'phone_number',
            'age',
            'gender',
            'course',
            'year_of_study',
            'bio',
            'profile_photo',
            'is_verified',
        ]

        read_only_fields = [
            'university',
            'registration_number',
            'is_verified',
        ]



class UserSerializer(serializers.ModelSerializer):
    profile = StudentProfileSerializer(required=False)

    verification_status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'profile',
            'verification_status'
        ]

        read_only_fields = ['username', 'email', 'verification_status']

    def get_verification_status(self, obj):
        verification = StudentVerification.objects.filter(
            user=obj
        ).first()

        if verification:
            return verification.status

        return None

    def update(self, instance, validated_data):
        profile_data = validated_data.pop('profile', None)

        instance.first_name = validated_data.get(
            'first_name',
            instance.first_name
        )

        instance.last_name = validated_data.get(
            'last_name',
            instance.last_name
        )

        instance.save()

        if profile_data:
            profile = instance.profile

            for field, value in profile_data.items():
                setattr(profile, field, value)

            profile.save()

        return instance


# 2. Registration Serializer
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    university = serializers.CharField(write_only=True)
    registration_number = serializers.CharField(write_only=True)
    phone_number = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'university',
            'registration_number',
            'phone_number'
        ]

    def validate_email(self, value):
        value = value.lower().strip()

        if not value.endswith('@students.ku.ac.ke'):
            raise serializers.ValidationError(
                'Please use your Kenyatta University student email.'
            )

        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                'An account with this email already exists.'
            )

        return value

    def create(self, validated_data):
        university = validated_data.pop('university')
        reg_num = validated_data.pop('registration_number')
        phone = validated_data.pop('phone_number')

        # Create the user
        user = User.objects.create_user(**validated_data)

        # Generate a 6-digit verification code
        verification_code = str(random.randint(100000, 999999))

        # Create student profile
        StudentProfile.objects.create(
            user=user,
            university=university,
            registration_number=reg_num,
            phone_number=phone,
            verification_code=verification_code,
            verification_code_created_at=timezone.now()
        )

        # Send verification email
        send_mail(
            subject='Verify your Kejani account',
            message=f'''
Hello {user.first_name or user.username},

Welcome to Kejani!

Your university email verification code is:

{verification_code}

Enter this code in Kejani to verify your account.

If you did not create this account, please ignore this email.
''',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
        )

        return user

# 3. Preferences Serializer

class PreferencesSerializer(serializers.ModelSerializer):
    class Meta:
        model = Preferences
        fields = [
            'id',
            'user',
            'budget_max',
            'preferred_location',
            'cleanliness_level',
            'study_habits',
            'smoking_allowed',
            'guests_allowed',
            'noise_level',
            'sleep_schedule',
            'pets_allowed',
        ]

        read_only_fields = ['id', 'user']

    def validate_budget_max(self, value):
        if value < 0:
            raise serializers.ValidationError(
                'Budget cannot be negative.'
            )

        return value

    def validate_cleanliness_level(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                'Cleanliness level must be between 1 and 5.'
            )

        return value

# Student Verification Serializer
class StudentVerificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentVerification
        fields = [
            'student_id',
            'selfie_with_id',
            'status',
            'submitted_at',
            'reviewed_at',
            'rejection_reason',
        ]

        read_only_fields = [
            'status',
            'submitted_at',
            'reviewed_at',
            'rejection_reason',
        ]


# 4. Room Listing Serializer
class RoomListingSerializer(serializers.ModelSerializer):
    owner = serializers.CharField(
        source='owner.username',
        read_only=True
    )

    # Accept multiple uploaded photos
    uploaded_photos = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False
    )

    # Return the URLs of photos belonging to a listing
    photos = serializers.SerializerMethodField()

    class Meta:
        model = RoomListing
        fields = [
            'id',
            'owner',
            'title',
            'description',
            'location',
            'address',
            'distance_from_ku',
            'property_type',
            'total_rent',
            'rent_per_person',
            'deposit',
            'current_occupants',
            'spaces_available',
            'furnished',
            'utilities_included',
            'gender_preference',
            'move_in_date',
            'amenities',
            'status',
            'is_active',
            'created_at',
            'uploaded_photos',
            'photos',
        ]

        read_only_fields = [
            'id',
            'owner',
            'rent_per_person',
            'created_at',
            'photos',
        ]

    def validate_uploaded_photos(self, value):
        if len(value) > 5:
            raise serializers.ValidationError(
                "You can upload a maximum of 5 photos."
            )

        return value

    def get_photos(self, obj):
        request = self.context.get('request')

        photo_urls = []

        for photo in obj.photos.all():
            if photo.image:
                url = photo.image.url

                if request:
                    url = request.build_absolute_uri(url)

                photo_urls.append(url)

        return photo_urls

    def create(self, validated_data):
        uploaded_photos = validated_data.pop(
            'uploaded_photos', []
        )

        listing = RoomListing.objects.create(**validated_data)

        for photo in uploaded_photos:
            RoomListingPhoto.objects.create(
                listing=listing,
                image=photo
            )

        return listing
    
    def validate_status(self, value):
        if self.instance and value != self.instance.status:
            raise serializers.ValidationError(
                "Listing verification status can only be changed by an administrator."
            )
        return value

# 5. Match Serializer
class MatchSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username')
    match_score = serializers.IntegerField()

    compatibility = serializers.SerializerMethodField()

    def get_compatibility(self, obj):
        if obj.match_score >= 60:
            return "Compatible"
        elif obj.match_score >= 30:
            return "Moderately compatible"
        else:
            return "Low predicted compatibility"

    class Meta:
        model = Preferences
        fields = [
            'user',
            'username',
            'match_score',
            'compatibility',
        ]

# 6. Student Interaction Serializer

class StudentInteractionSerializer(serializers.ModelSerializer):

    class Meta:
        model = StudentInteraction
        fields = [
            'id',
            'student',
            'target_student',
            'action',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'student',
            'created_at',
            'updated_at',
        ]

    def validate_target_student(self, value):
        request = self.context.get('request')

        if request and value == request.user:
            raise serializers.ValidationError(
                "You cannot interact with your own profile."
            )

        return value


# 7. Discover Student Serializer

class DiscoverStudentSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username')
    first_name = serializers.CharField(source='user.first_name')
    last_name = serializers.CharField(source='user.last_name')

    age = serializers.IntegerField(source='user.profile.age')
    gender = serializers.CharField(source='user.profile.gender')
    course = serializers.CharField(source='user.profile.course')
    year_of_study = serializers.IntegerField(
        source='user.profile.year_of_study'
    )
    bio = serializers.CharField(source='user.profile.bio')
    profile_photo = serializers.ImageField(
        source='user.profile.profile_photo',
        read_only=True
    )

    match_score = serializers.IntegerField()
    compatibility = serializers.CharField()

    compatibility_details = serializers.DictField()

    class Meta:
        model = Preferences
        fields = [
            'user',
            'username',
            'first_name',
            'last_name',
            'age',
            'gender',
            'course',
            'year_of_study',
            'bio',
            'profile_photo',
            'budget_max',
            'preferred_location',
            'cleanliness_level',
            'study_habits',
            'smoking_allowed',
            'guests_allowed',
            'noise_level',
            'sleep_schedule',
            'pets_allowed',
            'match_score',
            'compatibility',
            'compatibility_details',
        ]
