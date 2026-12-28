
import os
import django

os.environ.setdefault(
    "DJANGO_SETTINGS_MODULE",
    "kejani_core.settings"
)

django.setup()

from django.contrib.auth.models import User
from core.matching import create_pair_features

# Retrieve two existing test students
student_a = User.objects.get(username="testuser7")
student_b = User.objects.get(username="testuser8")

# Retrieve their preferences
preferences_a = student_a.preferences
preferences_b = student_b.preferences

# Generate features
features = create_pair_features(
    preferences_a,
    preferences_b
)

print("Extracted features:")
for feature, value in features.items():
    print(f"{feature}: {value}")
