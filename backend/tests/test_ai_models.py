from app.ai.models import EnvironmentalExplanation

mock_response = EnvironmentalExplanation(
    summary="Urban heat islands occur when cities become warmer than surrounding areas.",
    causes=[
        "Concrete and asphalt absorb and retain heat.",
        "Limited vegetation reduces natural cooling."
    ],
    impacts=[
        "Higher temperatures can increase heat stress.",
        "Urban ecosystems can be affected."
    ],
    solutions={
        "individual": [
            "Use shade and stay hydrated during very hot periods."
        ],
        "community": [
            "Increase tree cover and create shaded public spaces."
        ],
        "government": [
            "Develop urban cooling and heat-response plans."
        ],
        "industry": [
            "Use heat-reducing materials in buildings and infrastructure."
        ]
    },
    recommended_actions=[
        "Increase vegetation around buildings.",
        "Use shaded or cooler surfaces where possible."
    ]
)

print(mock_response.model_dump_json(indent=2))