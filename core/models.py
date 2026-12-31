
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator, MaxValueValidator


# 1. Student Profile
class StudentProfile(models.Model):

    GENDER_CHOICES = [
        ('female', 'Female'),
        ('male', 'Male'),
        ('prefer_not_to_say', 'Prefer not to say'),
    ]

    YEAR_CHOICES = [
        (1, 'First year'),
        (2, 'Second year'),
        (3, 'Third year'),
        (4, 'Fourth year'),
        (5, 'Fifth year'),
        (6, 'Sixth year'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='profile'
    )

    university = models.CharField(max_length=250)

    registration_number = models.CharField(
        max_length=100,
        unique=True
    )

    phone_number = models.CharField(max_length=15)

    # Personal and academic information
    age = models.PositiveIntegerField(
        null=True,
        blank=True,
        validators=[
            MinValueValidator(16),
            MaxValueValidator(100)
        ]
    )

    gender = models.CharField(
        max_length=30,
        choices=GENDER_CHOICES,
        blank=True
    )

    course = models.CharField(
        max_length=200,
        blank=True
    )

    year_of_study = models.PositiveIntegerField(
        choices=YEAR_CHOICES,
        null=True,
        blank=True
    )

    bio = models.CharField(
        max_length=300,
        blank=True
    )

    profile_photo = models.ImageField(
        upload_to='profile_photos/',
        null=True,
        blank=True
    )

    # University email verification
    is_verified = models.BooleanField(default=False)

    verification_code = models.CharField(
        max_length=6,
        blank=True,
        null=True
    )

    verification_code_created_at = models.DateTimeField(
        blank=True,
        null=True
    )

    def __str__(self):
        return f"{self.user.username} - {self.university}"


# 2. Roommate and Lifestyle Preferences
class Preferences(models.Model):

    NOISE_LEVEL_CHOICES = [
        ('quiet', 'Mostly quiet'),
        ('moderate', 'Moderate noise is okay'),
        ('lively', 'Lively environment'),
    ]

    SLEEP_SCHEDULE_CHOICES = [
        ('early', 'Early sleeper'),
        ('late', 'Night owl'),
        ('flexible', 'Flexible'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='preferences'
    )

    budget_max = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00
    )

    preferred_location = models.CharField(
        max_length=200,
        default='',
        blank=True
    )

    cleanliness_level = models.IntegerField(default=3)

    study_habits = models.CharField(
        max_length=50,
        default='Flexible',
        blank=True
    )

    smoking_allowed = models.BooleanField(default=False)

    guests_allowed = models.BooleanField(default=True)

    # Additional lifestyle preferences
    noise_level = models.CharField(
        max_length=20,
        choices=NOISE_LEVEL_CHOICES,
        blank=True
    )

    sleep_schedule = models.CharField(
        max_length=20,
        choices=SLEEP_SCHEDULE_CHOICES,
        blank=True
    )

    pets_allowed = models.BooleanField(
        null=True,
        blank=True
    )

    class Meta:
        verbose_name_plural = "Preferences"

    def __str__(self):
        return f"Preferences for {self.user.username}"


# 3. Student Identity Verification
class StudentVerification(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending review'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='student_verification'
    )

    student_id = models.ImageField(
        upload_to='student_verification/ids/'
    )

    selfie_with_id = models.ImageField(
        upload_to='student_verification/selfies/'
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    submitted_at = models.DateTimeField(auto_now_add=True)

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verification_reviews'
    )

    rejection_reason = models.TextField(blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.status}"


# 4. Accommodation Listings
class RoomListing(models.Model):

    PROPERTY_TYPES = [
        ('bedsitter', 'Bedsitter'),
        ('single_room', 'Single Room'),
        ('one_bedroom', '1 Bedroom'),
        ('two_bedroom', '2 Bedroom'),
        ('three_bedroom', '3 Bedroom'),
        ('shared_apartment', 'Shared Apartment'),
        ('shared_room', 'Shared Room'),
        ('other', 'Other'),
    ]

    GENDER_PREFERENCES = [
        ('any', 'Any'),
        ('male', 'Male'),
        ('female', 'Female'),
    ]

    STATUS_CHOICES = [
    ('pending', 'Pending'),
    ('approved', 'Approved'),
    ('rejected', 'Rejected'),
    ]

    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='listings'
    )

    title = models.CharField(max_length=200)

    description = models.TextField()

    location = models.CharField(max_length=200)

    distance_from_ku = models.DecimalField(
    max_digits=4,
    decimal_places=1,
    null=True,
    blank=True
    )

    address = models.CharField(
        max_length=255,
        blank=True,
        default=''
    )

    deposit = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    property_type = models.CharField(
        max_length=20,
        choices=PROPERTY_TYPES,
        default='bedsitter'
    )

    total_rent = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    rent_per_person = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        editable=False
    )

    current_occupants = models.PositiveIntegerField(default=1)

    spaces_available = models.PositiveIntegerField(default=1)

    furnished = models.BooleanField(default=False)

    utilities_included = models.BooleanField(default=False)

    gender_preference = models.CharField(
        max_length=10,
        choices=GENDER_PREFERENCES,
        default='any'
    )

    move_in_date = models.DateField(
        blank=True,
        null=True
    )

    amenities = models.TextField(
        blank=True,
        default=''
    )

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='pending'
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        total_people = self.current_occupants + self.spaces_available

        if total_people > 0:
            self.rent_per_person = self.total_rent / total_people
        else:
            self.rent_per_person = self.total_rent

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.title} - KES {self.rent_per_person}/person"


class RoomListingPhoto(models.Model):
    listing = models.ForeignKey(
        RoomListing,
        on_delete=models.CASCADE,
        related_name='photos'
    )

    image = models.ImageField(upload_to='listing_photos/')

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Photo for {self.listing.title}"

# 5. Student Likes and Passes
class StudentInteraction(models.Model):

    ACTION_CHOICES = [
        ('like', 'Like'),
        ('pass', 'Pass'),
    ]

    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='sent_interactions'
    )

    target_student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='received_interactions'
    )

    action = models.CharField(
        max_length=10,
        choices=ACTION_CHOICES
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('student', 'target_student')
        ordering = ['-updated_at']

    def __str__(self):
        return (
            f"{self.student.username} "
            f"{self.action} "
            f"{self.target_student.username}"
        )
