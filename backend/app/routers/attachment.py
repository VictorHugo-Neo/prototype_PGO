from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import logging
import os
import uuid
from .. import crud, models, schemas, deps
from ..database import get_db

router = APIRouter(prefix="/attachments", tags=["attachments"])


UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

logger = logging.getLogger(__name__)

# Abaixo do limite de 25 MB do Caddy, para a mensagem de erro vir da API.
MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024
MAX_ATTACHMENTS_PER_TASK = 30
ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".odt", ".rtf", ".txt", ".md", ".tex", ".bib",
    ".xls", ".xlsx", ".ods", ".csv",
    ".ppt", ".pptx", ".odp",
    ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".zip", ".rar", ".7z",
}


def clean_filename(raw: str | None) -> str:
    """Nome só para exibir e baixar: sem pastas, sem caracteres de controle, tamanho limitado."""
    name = os.path.basename((raw or "").replace("\\", "/")).strip()
    name = "".join(ch for ch in name if ch.isprintable() and ch not in '<>:"/\\|?*')
    if not name or name.startswith("."):
        name = f"arquivo{name}"
    stem, ext = os.path.splitext(name)
    return stem[:120] + ext[:10]


def verify_task_access(task: models.Task, user: models.User) -> None:
    guidance = task.guidance if task else None
    if not guidance or user.id not in (
        guidance.student_id, guidance.advisor_id, guidance.coadvisor_id
    ):
        raise HTTPException(status_code=403, detail="Você não tem permissão para acessar os anexos desta tarefa")


def get_task_with_access(db: Session, task_id: int, user: models.User) -> models.Task:
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")
    verify_task_access(task, user)
    return task

@router.post("/task/{task_id}", response_model=schemas.AttachmentResponse)
async def upload_file(
    task_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    get_task_with_access(db, task_id, current_user)

    display_name = clean_filename(file.filename)
    extension = os.path.splitext(display_name)[1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Tipo de arquivo não permitido. Envie documentos, planilhas, apresentações, imagens ou arquivos compactados.",
        )

    count = db.query(models.Attachment).filter(models.Attachment.task_id == task_id).count()
    if count >= MAX_ATTACHMENTS_PER_TASK:
        raise HTTPException(status_code=400, detail=f"Cada tarefa aceita no máximo {MAX_ATTACHMENTS_PER_TASK} anexos.")

    # Extensão da lista acima, nunca a do cliente sem checagem; nome em disco é aleatório.
    file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}{extension}")
    written = 0
    try:
        with open(file_path, "wb") as buffer:
            while chunk := file.file.read(1024 * 1024):
                written += len(chunk)
                if written > MAX_ATTACHMENT_BYTES:
                    break
                buffer.write(chunk)
    except Exception:
        logger.exception("Falha ao salvar anexo da tarefa %s", task_id)
        _discard(file_path)
        raise HTTPException(status_code=500, detail="Erro ao salvar o arquivo.")
    if written > MAX_ATTACHMENT_BYTES:
        _discard(file_path)
        raise HTTPException(status_code=413, detail="O arquivo deve ter no máximo 20 MB.")

    db_attachment = models.Attachment(
        filename=display_name,
        file_path=file_path,
        task_id=task_id
    )
    
    db.add(db_attachment)
    db.commit()
    db.refresh(db_attachment)

    return db_attachment

def _discard(path: str) -> None:
    try:
        os.remove(path)
    except OSError:
        pass


@router.get("/task/{task_id}", response_model=List[schemas.AttachmentResponse])
def get_attachments_by_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    get_task_with_access(db, task_id, current_user)
    return db.query(models.Attachment).filter(models.Attachment.task_id == task_id).all()

@router.delete("/{attachment_id}", status_code=204)
def delete_attachment(
    attachment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    attachment = db.query(models.Attachment).filter(models.Attachment.id == attachment_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Anexo não encontrado")

    verify_task_access(attachment.task, current_user)

    if attachment.file_path and os.path.exists(attachment.file_path):
        try:
            os.remove(attachment.file_path)
        except OSError:
            pass

    db.delete(attachment)
    db.commit()
    return None


@router.get("/{attachment_id}/download")
def download_attachment(
    attachment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    attachment = db.query(models.Attachment).filter(models.Attachment.id == attachment_id).first()
    if not attachment:
        raise HTTPException(status_code=404, detail="Anexo não encontrado")

    verify_task_access(attachment.task, current_user)

    if not attachment.file_path or not os.path.isfile(attachment.file_path):
        raise HTTPException(status_code=404, detail="Arquivo não encontrado no servidor")

    # Sempre como download e sem o navegador adivinhar o tipo: nada de abrir HTML no domínio do site.
    return FileResponse(
        attachment.file_path,
        filename=attachment.filename,
        media_type="application/octet-stream",
        content_disposition_type="attachment",
        headers={"X-Content-Type-Options": "nosniff"},
    )
