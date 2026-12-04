from app.database import Base, SessionLocal, engine
from app.models import EnvironmentalIssue

# Make sure all tables exist before seeding.
Base.metadata.create_all(bind=engine)

db = SessionLocal()

issues = [
    EnvironmentalIssue(
        title="Climate Change",
        category="Climate",
        description="Long-term changes in Earth's temperature and weather patterns.",
        severity="high",
        causes="Greenhouse gas emissions, fossil fuel use, and deforestation.",
        impacts="Rising temperatures, extreme weather, melting ice, and sea-level rise.",
        status="active",
    ),

    EnvironmentalIssue(
        title="Deforestation",
        category="Forests",
        description="The large-scale removal of forests for agriculture, development, and other activities.",
        severity="high",
        causes="Agriculture, logging, infrastructure development, and urban expansion.",
        impacts="Habitat loss, biodiversity decline, soil erosion, and increased carbon emissions.",
        status="active",
    ),

    EnvironmentalIssue(
        title="Water Scarcity",
        category="Water",
        description="A lack of sufficient clean and accessible water to meet human and environmental needs.",
        severity="high",
        causes="Climate change, overuse of water, pollution, and poor water management.",
        impacts="Threats to drinking water, agriculture, ecosystems, and public health.",
        status="active",
    ),

    EnvironmentalIssue(
        title="Plastic Pollution",
        category="Pollution",
        description="The accumulation of plastic waste in land and water environments.",
        severity="high",
        causes="Single-use plastics, poor waste management, and plastic production.",
        impacts="Damage to wildlife, polluted oceans, microplastics, and ecosystem disruption.",
        status="active",
    ),

    EnvironmentalIssue(
        title="Soil Degradation",
        category="Soil",
        description="The decline in soil quality and fertility caused by erosion, pollution and poor land management.",
        severity="high",
        causes="Erosion, overuse of chemical fertilisers, compaction, salinisation, deforestation, and pollution.",
        impacts="Lower crop yields, food insecurity, loss of stored carbon, flooding, and biodiversity loss.",
        status="active",
    ),
]

if db.query(EnvironmentalIssue).count() > 0:
    print("ℹ️  Environmental issues already exist - nothing to do.")
else:
    db.add_all(issues)
    db.commit()
    print("✅ Environmental issues added successfully!")

db.close()