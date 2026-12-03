from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import shutil
import os
import uuid
from .. import crud, models, schemas, deps
from ..database import get_db

router = APIRouter(prefix="/attachments", tags=["attachments"])


UPLOAD_DIR = "static/uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True) 


def verify_task_access(task: models.Task, user: models.User) -> None:
    """Só o aluno, o orientador ou o coorientador da orientação da tarefa têm acesso aos anexos."""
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



    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)


    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erro ao salvar arquivo: {str(e)}")



    db_attachment = models.Attachment(
        filename=file.filename, 
        file_path=file_path,    
        task_id=task_id
    )
    
    db.add(db_attachment)
    db.commit()
    db.refresh(db_attachment)

    return db_attachment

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

    return FileResponse(attachment.file_path, filename=attachment.filename)
