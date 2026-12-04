from app.database import SessionLocal
from app.models import EnvironmentalIssue, Source

db = SessionLocal()

issues = db.query(EnvironmentalIssue).all()

if not issues:
    print("❌ No environmental issues found!")
    db.close()
    exit()

sources = [
    Source(
        issue_id=issues[0].id,
        organization="NASA",
        title="Urban Heat Islands",
        description="Cities are getting warmer as buildings, roads, and other surfaces absorb and retain heat.",
        image_url="https://images.unsplash.com/photo-1444723121867-7a241cacace9",
        url="https://earthobservatory.nasa.gov/",
    ),

    Source(
        issue_id=issues[1].id,
        organization="UNEP",
        title="Plastic Pollution",
        description="Plastic pollution continues to threaten ecosystems, wildlife, and communities around the world.",
        image_url="https://images.unsplash.com/photo-1530587191325-3db32d826c18",
        url="https://www.unep.org/",
    ),

    Source(
        issue_id=issues[2].id,
        organization="FAO",
        title="Global Forest Resources",
        description="Forests play a critical role in biodiversity, climate regulation, and the health of our planet.",
        image_url="https://images.unsplash.com/photo-1448375240586-882707db888b",
        url="https://www.fao.org/",
    ),

    Source(
        issue_id=issues[3].id,
        organization="UNEP",
        title="Electronic Waste",
        description="Electronic waste is growing rapidly and can release harmful substances when improperly handled.",
        image_url="https://images.unsplash.com/photo-1550009158-9ebf69173e03",
        url="https://www.unep.org/",
    )
]

db.add_all(sources)
db.commit()

print("✅ Sources added successfully!")

db.close()