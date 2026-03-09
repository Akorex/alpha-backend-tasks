from fastapi import APIRouter, Depends, HTTPException, Response, Request
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.briefing import BriefingCreate, BriefingGenerateResponse, BriefingRead
from app.services import briefing_service
from app.services.report_formatter import ReportFormatter

router = APIRouter(prefix="/briefings", tags=["briefings"])

_formatter = ReportFormatter()


def _get_briefing_or_404(briefing_id: int, db: Session):
    briefing = briefing_service.get_briefing(db, briefing_id)
    if briefing is None:
        raise HTTPException(status_code=404, detail=f"Briefing {briefing_id} not found")
    return briefing


@router.post("", status_code=201, response_model=BriefingRead)
def create_briefing(payload: BriefingCreate, db: Session = Depends(get_db)):
    briefing = briefing_service.create_briefing(db, payload)
    return _to_read(briefing)


@router.get("/{briefing_id}", response_model=BriefingRead)
def get_briefing(briefing_id: int, db: Session = Depends(get_db)):
    briefing = _get_briefing_or_404(briefing_id, db)
    return _to_read(briefing)


@router.post("/{briefing_id}/generate", response_model=BriefingGenerateResponse)
def generate_briefing(briefing_id: int, request: Request, db: Session = Depends(get_db)):
    briefing = _get_briefing_or_404(briefing_id, db)
    rendered_html = _formatter.render_briefing_report(briefing)
    updated = briefing_service.generate_briefing(db, briefing_id, rendered_html)

    return {
        "id": updated.id,
        "is_generated": updated.is_generated,
        "generated_at": updated.generated_at,
        "html_url": str(request.base_url) + f"briefings/{briefing_id}/html",
    }


@router.get("/{briefing_id}/html")
def get_briefing_html(briefing_id: int, db: Session = Depends(get_db)):
    briefing = _get_briefing_or_404(briefing_id, db)

    if not briefing.is_generated or briefing.rendered_html is None:
        raise HTTPException(
            status_code=409,
            detail="Report has not been generated yet. Call POST /briefings/{id}/generate first.",
        )

    return Response(content=briefing.rendered_html, media_type="text/html")


def _to_read(briefing) -> BriefingRead:
    return BriefingRead(
        id=briefing.id,
        company_name=briefing.company_name,
        ticker=briefing.ticker,
        sector=briefing.sector,
        analyst_name=briefing.analyst_name,
        summary=briefing.summary,
        recommendation=briefing.recommendation,
        is_generated=briefing.is_generated,
        generated_at=briefing.generated_at,
        created_at=briefing.created_at,
        key_points=[
            p.content for p in sorted(briefing.points, key=lambda p: p.display_order)
        ],
        risks=[
            r.content for r in sorted(briefing.risks, key=lambda r: r.display_order)
        ],
        metrics=briefing.metrics,
    )