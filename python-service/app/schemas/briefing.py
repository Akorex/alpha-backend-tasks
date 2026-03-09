from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from pydantic.alias_generators import to_camel


class MetricCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    value: str = Field(min_length=1, max_length=120)


class MetricRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    value: str


class BriefingCreate(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

    company_name: str = Field(min_length=1, max_length=200)
    ticker: str = Field(min_length=1, max_length=20)
    sector: str = Field(min_length=1, max_length=120)
    analyst_name: str = Field(min_length=1, max_length=160)
    summary: str = Field(min_length=1)
    recommendation: str = Field(min_length=1)
    key_points: list[str] = Field(min_length=2)
    risks: list[str] = Field(min_length=1)
    metrics: list[MetricCreate] = Field(default_factory=list)

    @field_validator("ticker")
    @classmethod
    def normalize_ticker(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("key_points", "risks")
    @classmethod
    def items_must_be_non_empty(cls, v: list[str]) -> list[str]:
        for item in v:
            if not item.strip():
                raise ValueError("Items must not be empty strings")
        return [item.strip() for item in v]

    @model_validator(mode="after")
    def metric_names_must_be_unique(self) -> "BriefingCreate":
        names = [m.name.strip().lower() for m in self.metrics]
        if len(names) != len(set(names)):
            raise ValueError("Metric names must be unique within a briefing")
        return self


class BriefingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_name: str
    ticker: str
    sector: str
    analyst_name: str
    summary: str
    recommendation: str
    is_generated: bool
    generated_at: datetime | None
    created_at: datetime
    key_points: list[str]
    risks: list[str]
    metrics: list[MetricRead]


class BriefingGenerateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_generated: bool
    generated_at: datetime | None
    html_url: str