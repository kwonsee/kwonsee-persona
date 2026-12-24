# 사주 입력 개발 전달서

흐름: 화면 → `SajuInputRequest`(DTO) → `SajuInput`(Entity) → `SajuInputModel`(DB) → `SajuInputResponse`(DTO) → 화면

필요 패키지: `pip install fastapi sqlalchemy "psycopg[binary]"` (Python 3.11 이상)

파일명은 Python에서 import할 수 있도록 하이픈 대신 밑줄을 쓴다.

## 필드 대응

| 화면(DTO) | VO / Entity | DB 컬럼 | 규칙 |
|---|---|---|---|
| (응답만) `input_id` | `input_id` | BIGINT PK | DB 자동 생성 |
| `name` | `name` | VARCHAR(50) | 선택 |
| `birth_date` | `BirthDate.value` | CHAR(10) | 필수. 음력 2월 30일 때문에 DATE 금지 |
| `calendar_type` | `BirthDate.calendar_type` | VARCHAR(5) | 필수. solar / lunar |
| `is_leap_month` | `BirthDate.is_leap_month` | BOOLEAN | 기본 false. 음력만 true 가능 |
| `birth_time` | `birth_time` | TIME | 모르면 null. 00:00으로 바꾸지 않는다 |
| `gender` | `gender` | VARCHAR(6) | 필수. male / female |
| (응답만) `created_at` | `created_at` | TIMESTAMPTZ | DB 자동 생성 |

## 1. VO

양력/음력, 성별, 생년월일처럼 값 자체가 의미인 것. 생년월일·양력/음력·윤달은 `BirthDate` 하나로 묶는다. 셋이 함께 있어야 날짜가 정해지기 때문이다.

`app/domain/saju_vo.py`

```python
from dataclasses import dataclass
from datetime import date
from enum import Enum
import re


class CalendarType(str, Enum):
    SOLAR = "solar"
    LUNAR = "lunar"


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"


@dataclass(frozen=True)
class BirthDate:
    """생년월일 + 양력/음력 + 윤달. 셋이 함께 있어야 하나의 날짜가 된다."""

    value: str  # YYYY-MM-DD. 음력 2월 30일 때문에 date 타입을 쓰지 않는다.
    calendar_type: CalendarType
    is_leap_month: bool = False

    def __post_init__(self) -> None:
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", self.value):
            raise ValueError("생년월일은 YYYY-MM-DD 형식이어야 합니다.")
        year, month, day = map(int, self.value.split("-"))

        if self.calendar_type is CalendarType.SOLAR:
            if self.is_leap_month:
                raise ValueError("양력에는 윤달을 선택할 수 없습니다.")
            try:
                date(year, month, day)
            except ValueError:
                raise ValueError("존재하지 않는 양력 날짜입니다.") from None
        elif not (1 <= month <= 12 and 1 <= day <= 30):
            raise ValueError("올바른 음력 날짜가 아닙니다.")
```

## 2. Entity

`input_id`로 구분되는 사주 입력 1건.

`app/domain/saju_input.py`

```python
from dataclasses import dataclass
from datetime import datetime, time

from app.domain.saju_vo import BirthDate, Gender


@dataclass(eq=False)
class SajuInput:
    """사주 입력 엔티티. input_id로 구분한다."""

    birth_date: BirthDate
    gender: Gender
    name: str | None = None
    birth_time: time | None = None  # 모르면 None. 00:00으로 바꾸지 않는다.
    input_id: int | None = None  # 저장할 때 DB가 채운다.
    created_at: datetime | None = None  # 저장할 때 DB가 채운다.
```

## 3. DTO

화면과 주고받는 형식. 요청에는 `input_id`, `created_at`이 없고 응답에만 있다.

`app/application/saju_dto.py`

```python
from datetime import datetime, time

from pydantic import BaseModel, Field, model_validator

from app.domain.saju_input import SajuInput
from app.domain.saju_vo import BirthDate, CalendarType, Gender


class SajuInputRequest(BaseModel):
    """퍼블(화면) -> 서버"""

    name: str | None = Field(default=None, max_length=50)
    birth_date: str = Field(examples=["2000-01-15"])
    birth_time: str | None = Field(
        default=None,
        pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$",
        examples=["14:30"],
    )
    calendar_type: CalendarType
    is_leap_month: bool = False
    gender: Gender

    @model_validator(mode="after")
    def check_birth_date(self):
        self._to_birth_date()  # 날짜 규칙은 VO 한 곳에만 둔다. 위반하면 422 응답.
        return self

    def _to_birth_date(self) -> BirthDate:
        return BirthDate(self.birth_date, self.calendar_type, self.is_leap_month)

    def to_entity(self) -> SajuInput:
        return SajuInput(
            name=self.name,
            birth_date=self._to_birth_date(),
            birth_time=time.fromisoformat(self.birth_time) if self.birth_time else None,
            gender=self.gender,
        )


class SajuInputResponse(BaseModel):
    """서버 -> 퍼블(화면)"""

    input_id: int
    name: str | None
    birth_date: str
    birth_time: str | None
    calendar_type: CalendarType
    is_leap_month: bool
    gender: Gender
    created_at: datetime

    @classmethod
    def from_entity(cls, entity: SajuInput) -> "SajuInputResponse":
        return cls(
            input_id=entity.input_id,
            name=entity.name,
            birth_date=entity.birth_date.value,
            birth_time=(
                entity.birth_time.strftime("%H:%M")
                if entity.birth_time is not None
                else None
            ),
            calendar_type=entity.birth_date.calendar_type,
            is_leap_month=entity.birth_date.is_leap_month,
            gender=entity.gender,
            created_at=entity.created_at,
        )
```

## 4. DB 모델 (SQLAlchemy)

`saju_inputs` 테이블 매핑. 도메인이 DB를 모르게 하려고 Entity와 분리한다.

`app/infrastructure/saju_input_model.py`

```python
from datetime import datetime, time

from sqlalchemy import (
    BigInteger, Boolean, CHAR, CheckConstraint, DateTime, Identity, String, Time,
    false, func,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.domain.saju_input import SajuInput
from app.domain.saju_vo import BirthDate, CalendarType, Gender


class Base(DeclarativeBase):
    pass


class SajuInputModel(Base):
    """saju_inputs 테이블 매핑"""

    __tablename__ = "saju_inputs"
    __table_args__ = (
        CheckConstraint(r"birth_date ~ '^\d{4}-\d{2}-\d{2}$'", name="ck_birth_date"),
        CheckConstraint("calendar_type IN ('solar', 'lunar')", name="ck_calendar_type"),
        CheckConstraint("gender IN ('male', 'female')", name="ck_gender"),
        CheckConstraint(
            "calendar_type = 'lunar' OR is_leap_month = FALSE", name="ck_leap_month"
        ),
    )

    input_id: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), primary_key=True
    )
    name: Mapped[str | None] = mapped_column(String(50))
    birth_date: Mapped[str] = mapped_column(CHAR(10))
    birth_time: Mapped[time | None] = mapped_column(Time)
    calendar_type: Mapped[str] = mapped_column(String(5))
    is_leap_month: Mapped[bool] = mapped_column(Boolean, server_default=false())
    gender: Mapped[str] = mapped_column(String(6))
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    @classmethod
    def from_entity(cls, entity: SajuInput) -> "SajuInputModel":
        return cls(
            name=entity.name,
            birth_date=entity.birth_date.value,
            birth_time=entity.birth_time,
            calendar_type=entity.birth_date.calendar_type.value,
            is_leap_month=entity.birth_date.is_leap_month,
            gender=entity.gender.value,
        )

    def to_entity(self) -> SajuInput:
        return SajuInput(
            input_id=self.input_id,
            name=self.name,
            birth_date=BirthDate(
                self.birth_date, CalendarType(self.calendar_type), self.is_leap_month
            ),
            birth_time=self.birth_time,
            gender=Gender(self.gender),
            created_at=self.created_at,
        )
```

## 아직 없는 것

- 그 음력 날짜나 윤달이 해당 연도에 실제로 있었는지 검사 (음력→양력 변환을 만들 때 추가)
- Repository, UseCase, API 라우터
- 사주 계산
