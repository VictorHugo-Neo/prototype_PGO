from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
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

@router.post("/task/{task_id}", response_model=schemas.AttachmentResponse)
async def upload_file(
    task_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(deps.get_current_user)
):
    
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Tarefa não encontrada")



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

    # Só participantes da orientação (aluno, orientador ou coorientador) podem remover
    guidance = attachment.task.guidance if attachment.task else None
    if not guidance or current_user.id not in (
        guidance.student_id, guidance.advisor_id, guidance.coadvisor_id
    ):
        raise HTTPException(status_code=403, detail="Você não tem permissão para remover este anexo")

    if attachment.file_path and os.path.exists(attachment.file_path):
        try:
            os.remove(attachment.file_path)
        except OSError:
            pass

    db.delete(attachment)
    db.commit()
    return None
