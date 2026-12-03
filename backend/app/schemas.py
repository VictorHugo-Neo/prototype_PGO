from pydantic import BaseModel, EmailStr, ConfigDict, Field, field_validator
from typing import Annotated, Optional, List, Literal
from datetime import datetime
from .models import TypeUser, StatusTask

# Limites só nas entradas (criar/editar). As respostas não usam estes tipos: dado
# antigo maior que o limite continua sendo lido.
PersonName = Annotated[str, Field(min_length=1, max_length=120)]
Phone = Annotated[str, Field(max_length=30, pattern=r"^[0-9+()\-.\s]*$")]
Theme = Annotated[str, Field(min_length=1, max_length=250)]
TaskTitle = Annotated[str, Field(min_length=1, max_length=200)]
LongText = Annotated[str, Field(max_length=5000)]
ColumnTitle = Annotated[str, Field(max_length=60)]
Slug = Annotated[str, Field(max_length=80)]
MeetingTopic = Annotated[str, Field(min_length=1, max_length=300)]


class UserBase(BaseModel):
    name: str
    email: EmailStr
    type: TypeUser
    phone: Optional[str] = None

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    time_estimate: Optional[datetime] = None
    order: Optional[int] = 0

MIN_PASSWORD_LENGTH = 8
# bcrypt só usa os primeiros 72 bytes; acima disso o resto seria ignorado em silêncio.
MAX_PASSWORD_BYTES = 72


def validate_password_policy(value: str) -> str:
    if len(value) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"A senha deve ter no mínimo {MIN_PASSWORD_LENGTH} caracteres.")
    if len(value.encode("utf-8")) > MAX_PASSWORD_BYTES:
        raise ValueError("A senha é longa demais.")
    if value.strip() == "":
        raise ValueError("A senha não pode ser só espaços.")
    return value


class UserCreate(UserBase):
    name: PersonName
    phone: Optional[Phone] = None
    password: str
    signup_code: Optional[Annotated[str, Field(max_length=128)]] = None

    @field_validator("password")
    @classmethod
    def _password_policy(cls, value: str) -> str:
        return validate_password_policy(value)

class UserResponse(UserBase):
    id: int
    name: str
    email: str
    type: str
    phone: Optional[str] = None
    avatar_path: Optional[str] = None
    created_at: Optional[datetime] = None
    completed_tours: List[str] = []

    model_config = ConfigDict(from_attributes=True)

    @field_validator("completed_tours", mode="before")
    @classmethod
    def _tours_default(cls, value):
        return value or []

TourId = Literal["advisor-dashboard", "advisor-guidance", "student-guidance", "profile"]

class UserUpdate(BaseModel):
    # Senha não muda por aqui: use POST /auth/change-password, que pede a senha atual.
    model_config = ConfigDict(extra="forbid")

    name: Optional[PersonName] = None
    email: Optional[EmailStr] = None
    phone: Optional[Phone] = None


class PasswordChange(BaseModel):
    current_password: Annotated[str, Field(max_length=128)]
    new_password: str

    @field_validator("new_password")
    @classmethod
    def _password_policy(cls, value: str) -> str:
        return validate_password_policy(value)


class AccountDelete(BaseModel):
    password: Annotated[str, Field(max_length=128)]

class LoginData(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserSimple(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    type: Optional[str] = None
    avatar_path: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class GuidanceCreate(BaseModel):
    theme: str 
    advisor_id: int
    student_id: int
    coadvisor_id: Optional[int] = None

class GuidanceUpdate(BaseModel):
    theme: Optional[Theme] = None
    defense_date: Optional[datetime] = None
    coadvisor_id: Optional[int] = None

class DefenseDateUpdate(BaseModel):
    defense_date: datetime

class CoadvisorUpdate(BaseModel):
    coadvisor_email: EmailStr

class GuidanceLink(BaseModel):
    student_email: EmailStr
    theme: Theme
    defense_date: Optional[datetime] = None
    coadvisor_email: Optional[EmailStr] = None

class AvailableStudent(BaseModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    avatar_path: Optional[str] = None
    is_already_linked: bool = False
    active_theme: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class GuidanceResponse(BaseModel):
    id: int
    theme: str
    defense_date: Optional[datetime] = None
    advisor_id: Optional[int] = None
    coadvisor_id: Optional[int] = None
    student_id: Optional[int] = None
    student: Optional[UserSimple] = None
    coadvisor: Optional[UserSimple] = None
    model_config = ConfigDict(from_attributes=True)

class GuidanceList(BaseModel):
    id: int
    theme: str
    defense_date: Optional[datetime] = None 
    created_at: datetime
    advisor_id: Optional[int] = None
    coadvisor_id: Optional[int] = None
    student_id: Optional[int] = None
    student: UserSimple  
    advisor: Optional[UserSimple] = None
    coadvisor: Optional[UserSimple] = None
    user_role: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class TaskCreate(TaskBase):
    title: TaskTitle
    description: Optional[LongText] = None
    guidance_id: int
    status: Optional[Slug] = "pending"
    creator_id: Optional[int] = None

class TaskResponse(TaskBase):
    id: int
    guidance_id: int
    status: str
    creator_id: Optional[int] = None
    creator: Optional[UserSimple] = None
    creator_role: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class TaskUpdate(BaseModel):
    title: Optional[TaskTitle] = None
    description: Optional[LongText] = None
    time_estimate: Optional[datetime] = None
    status: Optional[Slug] = None
    order: Optional[int] = None

class TaskUpdateStatus(BaseModel):
    status: Slug

class KanbanColumnBase(BaseModel):
    title: str
    color: Optional[str] = "bg-gray-100"
    order: Optional[int] = 0

class KanbanColumnCreate(BaseModel):
    title: ColumnTitle
    color: Optional[Annotated[str, Field(max_length=40)]] = "bg-gray-100"
    order: Optional[int] = None

class KanbanColumnUpdate(BaseModel):
    title: Optional[ColumnTitle] = None
    color: Optional[Annotated[str, Field(max_length=40)]] = None
    order: Optional[int] = None

class KanbanColumnReorder(BaseModel):
    column_ids: Annotated[List[int], Field(max_length=100)]

class KanbanColumnResponse(BaseModel):
    id: int
    guidance_id: int
    title: str
    slug: str
    color: str
    order: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class CommentCreate(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=5000)]
    task_id: int

class CommentResponse(BaseModel):
    id: int
    content: str
    created_at: datetime
    user_name: str
    user_id: int
    user_role: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)


class AttachmentCreate(BaseModel):
    filename: str
    task_id: int

class AttachmentResponse(BaseModel):
    # Sem file_path: o caminho interno no servidor não interessa ao cliente.
    id: int
    filename: str
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class NotificationResponse(BaseModel):
    id: int
    message: str
    read: bool
    created_at: datetime
    link: Optional[str] = None
    sender_id: Optional[int] = None
    sender_name: Optional[str] = None
    title: Optional[str] = None
    channel: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

class NotificationSendRequest(BaseModel):
    target_type: str
    student_id: Optional[int] = None
    channel: Literal["platform", "whatsapp", "both"] = "both"
    title: Optional[Annotated[str, Field(max_length=120)]] = None
    message: Annotated[str, Field(max_length=2000)]

class RecipientDispatchResult(BaseModel):
    student_id: int
    student_name: str
    student_phone: Optional[str] = None
    platform_success: bool = False
    whatsapp_success: bool = False
    whatsapp_skipped_no_phone: bool = False
    whatsapp_error: Optional[str] = None

class NotificationSendSummaryResponse(BaseModel):
    total_targeted: int
    platform_count: int
    whatsapp_count: int
    whatsapp_skipped_no_phone_count: int
    whatsapp_failed_count: int
    results: List[RecipientDispatchResult]

class MeetingCreate(BaseModel):
    date: datetime
    topic: MeetingTopic
    guidance_id: int

MeetingStatus = Literal["pending", "confirmed", "rejected"]

class MeetingUpdateStatus(BaseModel):
    status: MeetingStatus

class MeetingUpdate(BaseModel):
    date: Optional[datetime] = None
    topic: Optional[MeetingTopic] = None
    status: Optional[MeetingStatus] = None

class MeetingResponse(BaseModel):
    id: int
    date: datetime
    topic: str
    status: str
    created_at: datetime
    guidance_id: Optional[int] = None
    creator_id: Optional[int] = None
    creator: Optional[UserSimple] = None
    creator_role: Optional[str] = None
    
    model_config = ConfigDict(from_attributes=True)

