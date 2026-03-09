from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.briefing import Briefing, BriefingMetric, BriefingPoint, BriefingRisk
from app.schemas.briefing import BriefingCreate


def create_briefing(db: Session, payload: BriefingCreate) -> Briefing:
    briefing = Briefing(
        company_name=payload.company_name.strip(),
        ticker=payload.ticker,
        sector=payload.sector.strip(),
        analyst_name=payload.analyst_name.strip(),
        summary=payload.summary.strip(),
        recommendation=payload.recommendation.strip(),
    )
    db.add(briefing)
    db.flush()

    for i, content in enumerate(payload.key_points):
        db.add(BriefingPoint(briefing_id=briefing.id, content=content, display_order=i))

    for i, content in enumerate(payload.risks):
        db.add(BriefingRisk(briefing_id=briefing.id, content=content, display_order=i))

    for metric in payload.metrics:
        db.add(BriefingMetric(
            briefing_id=briefing.id,
            name=metric.name.strip(),
            value=metric.value.strip(),
        ))

    db.commit()
    db.refresh(briefing)
    return _load_full(db, briefing.id)


def get_briefing(db: Session, briefing_id: int) -> Briefing | None:
    return _load_full(db, briefing_id)


def generate_briefing(db: Session, briefing_id: int, rendered_html: str) -> Briefing | None:
    briefing = _load_full(db, briefing_id)
    if briefing is None:
        return None

    briefing.is_generated = True
    briefing.generated_at = datetime.now(timezone.utc)
    briefing.rendered_html = rendered_html

    db.commit()
    db.refresh(briefing)
    return briefing


def get_rendered_html(db: Session, briefing_id: int) -> str | None:
    briefing = _load_full(db, briefing_id)
    if briefing is None:
        return None
    return briefing.rendered_html


def _load_full(db: Session, briefing_id: int) -> Briefing | None:
    stmt = (
        select(Briefing)
        .where(Briefing.id == briefing_id)
        .options(
            selectinload(Briefing.points),
            selectinload(Briefing.risks),
            selectinload(Briefing.metrics),
        )
    )
    return db.scalars(stmt).first()