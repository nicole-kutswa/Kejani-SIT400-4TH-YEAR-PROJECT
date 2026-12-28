
from core.ml.predictor import predict_compatibility

# Scenario 1: Students with very similar preferences
strong_match = {
    "location_same": 1,
    "budget_difference": 500,
    "cleanliness_difference": 0,
    "study_habits_same": 1,
    "smoking_same": 1,
    "guests_same": 1
}

# Scenario 2: Students with very different preferences
weak_match = {
    "location_same": 0,
    "budget_difference": 10000,
    "cleanliness_difference": 3,
    "study_habits_same": 0,
    "smoking_same": 0,
    "guests_same": 0
}

# Scenario 3: Students with a mixture of similarities and differences
mixed_match = {
    "location_same": 1,
    "budget_difference": 3500,
    "cleanliness_difference": 2,
    "study_habits_same": 0,
    "smoking_same": 1,
    "guests_same": 0
}

test_cases = {
    "Strong match": strong_match,
    "Weak match": weak_match,
    "Mixed match": mixed_match
}

threshold_match = {
    "location_same": 1,
    "budget_difference": 1500,
    "cleanliness_difference": 2,
    "study_habits_same": 0,
    "smoking_same": 1,
    "guests_same": 1
}

result = predict_compatibility(threshold_match)

print("\nThreshold match")
print(f"Prediction: {result['compatible']}")
print(f"Probability: {result['probability'] * 100:.2f}%")

for name, features in test_cases.items():
    result = predict_compatibility(features)

    print(f"\n{name}")
    print(f"Prediction: {result['compatible']}")
    print(f"Probability: {result['probability'] * 100:.2f}%")
