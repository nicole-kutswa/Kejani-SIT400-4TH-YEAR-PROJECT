from core.ml.predictor import predict_compatibility

test_pair = {
    "location_same": 1,
    "budget_difference": 1000,
    "cleanliness_difference": 0,
    "study_habits_same": 1,
    "smoking_same": 1,
    "guests_same": 1
}

result = predict_compatibility(test_pair)

print(result)