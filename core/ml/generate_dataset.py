
import csv
import random
from pathlib import Path

# Make the results reproducible
random.seed(42)

# Possible student preferences
LOCATIONS = [
    "Kahawa",
    "Kahawa Wendani",
    "Ruiru",
    "Juja",
    "Kasarani",
    "Roy Sambu",
    "Thika Road",
    "Zimmerman"
]

STUDY_HABITS = ["Quiet", "Social", "Flexible"]

NUM_PAIRS = 10000


def generate_student():
    return {
        "location": random.choice(LOCATIONS),
        "budget": random.randrange(5000, 30001, 500),
        "cleanliness": random.randint(1, 5),
        "study_habits": random.choice(STUDY_HABITS),
        "smoking_allowed": random.choice([True, False]),
        "guests_allowed": random.choice([True, False])
    }


def create_pair_features(student_a, student_b):
    """Compare two students and extract ML features."""

    return {
        "location_same": int(
            student_a["location"] == student_b["location"]
        ),

        "budget_difference": abs(
            student_a["budget"] - student_b["budget"]
        ),

        "cleanliness_difference": abs(
            student_a["cleanliness"] - student_b["cleanliness"]
        ),

        "study_habits_same": int(
            student_a["study_habits"] == student_b["study_habits"]
        ),

        "smoking_same": int(
            student_a["smoking_allowed"] == student_b["smoking_allowed"]
        ),

        "guests_same": int(
            student_a["guests_allowed"] == student_b["guests_allowed"]
        )
    }


def generate_target(features):
    """
    Generate a synthetic compatibility label
    using the existing rule-based baseline.
    """

    score = 0

    if features["location_same"]:
        score += 25

    if features["budget_difference"] <= 2000:
        score += 25

    if features["study_habits_same"]:
        score += 20

    if features["cleanliness_difference"] <= 1:
        score += 15

    if features["smoking_same"]:
        score += 10

    if features["guests_same"]:
        score += 5

    return int(score >= 60)


def generate_dataset():
    dataset = []

    # Desired number of pairs in each category
    incompatible_pairs = 7000
    compatible_pairs = 3000

    # Generate incompatible pairs
    while len(dataset) < incompatible_pairs:
        student_a = generate_student()
        student_b = generate_student()

        features = create_pair_features(student_a, student_b)
        target = generate_target(features)

        if target == 0:
            features["compatible"] = target
            dataset.append(features)

    # Generate compatible pairs
    compatible_count = 0

    while compatible_count < compatible_pairs:
        student_a = generate_student()
        student_b = generate_student()

        features = create_pair_features(student_a, student_b)
        target = generate_target(features)

        if target == 1:
            features["compatible"] = target
            dataset.append(features)
            compatible_count += 1

    # Mix the two categories so they are not grouped together
    random.shuffle(dataset)

    return dataset

def save_dataset(dataset):

    output_path = Path(__file__).parent / "roommate_pairs.csv"

    with open(output_path, "w", newline="", encoding="utf-8") as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "location_same",
                "budget_difference",
                "cleanliness_difference",
                "study_habits_same",
                "smoking_same",
                "guests_same",
                "compatible"
            ]
        )

        writer.writeheader()
        writer.writerows(dataset)

    print(f"Dataset saved successfully: {output_path}")
    print(f"Total student pairs: {len(dataset)}")


if __name__ == "__main__":

    dataset = generate_dataset()

    save_dataset(dataset)
