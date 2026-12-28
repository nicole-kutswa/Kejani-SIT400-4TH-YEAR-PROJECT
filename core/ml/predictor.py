
import joblib
import pandas as pd
from pathlib import Path

# Locate and load the saved model
MODEL_PATH = Path(__file__).parent / "roommate_compatibility_model.joblib"

model = joblib.load(MODEL_PATH)


def predict_compatibility(features):
    """
    Predict compatibility between two students.
    """

    # Arrange input features using the model's original column order
    input_data = pd.DataFrame(
        [features],
        columns=model.feature_names_in_
    )

    # Make prediction
    prediction = model.predict(input_data)[0]

    # Get probability of compatibility
    probabilities = model.predict_proba(input_data)[0]

    return {
        "compatible": int(prediction),
        "probability": float(probabilities[1])
    }
