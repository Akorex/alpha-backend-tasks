from datetime import datetime, timezone
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, select_autoescape

from app.models.briefing import Briefing

_TEMPLATE_DIR = Path(__file__).resolve().parents[1] / "templates"


class ReportFormatter:
    def __init__(self) -> None:
        self._env = Environment(
            loader=FileSystemLoader(str(_TEMPLATE_DIR)),
            autoescape=select_autoescape(
                enabled_extensions=("html", "xml"),
                default_for_string=True,
            ),
        )

    def render_briefing_report(self, briefing: Briefing) -> str:
        template = self._env.get_template("briefing_report.html")
        view_model = self._build_view_model(briefing)
        return template.render(**view_model)

    def render_base(self, title: str, body: str) -> str:
        template = self._env.get_template("base.html")
        return template.render(
            title=title,
            body=body,
            generated_at=self.generated_timestamp(),
        )

    @staticmethod
    def _build_view_model(briefing: Briefing) -> dict:
        return {
            "report_title": f"{briefing.company_name} ({briefing.ticker}) — Analyst Briefing",
            "company_name": briefing.company_name,
            "ticker": briefing.ticker,
            "sector": briefing.sector,
            "analyst_name": briefing.analyst_name,
            "summary": briefing.summary,
            "recommendation": briefing.recommendation,
            "key_points": [
                p.content
                for p in sorted(briefing.points, key=lambda p: p.display_order)
            ],
            "risks": [
                r.content
                for r in sorted(briefing.risks, key=lambda r: r.display_order)
            ],
            "metrics": [
                {"name": m.name.strip().title(), "value": m.value}
                for m in briefing.metrics
            ],
            "has_metrics": len(briefing.metrics) > 0,
            "generated_at": ReportFormatter.generated_timestamp(),
        }

    @staticmethod
    def generated_timestamp() -> str:
        return datetime.now(timezone.utc).strftime("%d %B %Y at %H:%M UTC")