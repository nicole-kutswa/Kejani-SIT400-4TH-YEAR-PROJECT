
def create_pair_features(preferences_a, preferences_b):
    """
    Compare two students' preferences and produce
    the features required by the ML model.
    """

    return {
        "location_same": int(
            preferences_a.preferred_location.strip().lower()
            == preferences_b.preferred_location.strip().lower()
        ),

        "budget_difference": abs(
            float(preferences_a.budget_max)
            - float(preferences_b.budget_max)
        ),

        "cleanliness_difference": abs(
            preferences_a.cleanliness_level
            - preferences_b.cleanliness_level
        ),

        "study_habits_same": int(
            preferences_a.study_habits.strip().lower()
            == preferences_b.study_habits.strip().lower()
        ),

        "smoking_same": int(
            preferences_a.smoking_allowed
            == preferences_b.smoking_allowed
        ),

        "guests_same": int(
            preferences_a.guests_allowed
            == preferences_b.guests_allowed
        )
    }
