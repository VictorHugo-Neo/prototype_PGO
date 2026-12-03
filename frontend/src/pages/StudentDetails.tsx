import { useState } from 'react';
import { useParams } from 'react-router-dom';
import type { TaskStatus } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StudentHeader } from '../features/guidance/components/StudentHeader';
import { StudentProgressOverview } from '../features/guidance/components/progress/StudentProgressOverview';
import { KanbanBoard } from '../features/guidance/components/KanbanBoard';
import { GuidanceModals } from '../features/guidance/components/GuidanceModals';
import { useStudentGuidance } from '../features/guidance/hooks/useStudentGuidance';
import { SendNotificationModal } from '../features/notifications/components/SendNotificationModal';
import { StudentNotificationBanner } from '../features/notifications/components/StudentNotificationBanner';
import { StudentNotificationsModal } from '../features/notifications/components/StudentNotificationsModal';
import { GuidedTour } from '../features/onboarding/components/GuidedTour';
import { useTour } from '../features/onboarding/hooks/useTour';
import { TOURS } from '../features/onboarding/tours';

export default function StudentDetails() {
  const { id } = useParams<{ id: string }>();
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [isStudentNotifsModalOpen, setIsStudentNotifsModalOpen] = useState(false);

  const {
    guidance,
    tasks,
    columns,
    meetings,
    loading,
    myUserId,
    selectedTask,
    taskComments,
    taskAttachments,
    isCreateModalOpen,
    createTaskStatus,
    isMeetingModalOpen,
    isDefenseModalOpen,
    isCoadvisorModalOpen,
    imageSrc,
    isCropModalOpen,
    imgError,
    setSelectedTask,
    setIsCreateModalOpen,
    setIsMeetingModalOpen,
    setIsDefenseModalOpen,
    setIsCoadvisorModalOpen,
    setIsCropModalOpen,
    setImageSrc,
    setImgError,
    handleOpenCreateTask,
    handleTaskClick,
    handleStatusChange,
    handleDragEnd,
    handleAddComment,
    handleUploadAttachment,
    handleDeleteAttachment,
    handleCreateTask,
    handleUpdateTask,
    handleDeleteTask,
    handleAddColumn,
    handleUpdateColumn,
    handleDeleteColumn,
    handleMoveColumn,
    handleRequestMeeting,
    handleUpdateMeeting,
    handleDeleteMeeting,
    handleUpdateMeetingStatus,
    handleUpdateDefenseDate,
    handleSaveDefenseDate,
    handleDeleteDefenseDate,
    handleSaveCoadvisor,
    handleDeleteCoadvisor,
    handleDownloadReport,
    handlePreviewReport,
    isGeneratingPdf,
    handleFileChange,
    handleSaveCrop,
  } = useStudentGuidance(id);

  const isAdvisor = Boolean(
    (guidance?.advisor && myUserId === guidance.advisor.id) ||
    (guidance?.coadvisor && myUserId === guidance.coadvisor.id)
  );
  const tourId = guidance && myUserId ? (isAdvisor ? 'advisor-guidance' : 'student-guidance') : null;
  const tour = useTour(tourId, !loading && Boolean(guidance));

  if (loading) {
    return <LoadingSpinner fullScreen message="Carregando detalhes da orientação..." />;
  }

  if (!guidance) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <p className="text-gray-500 font-medium">Orientação não encontrada.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 sm:pb-0">
      <StudentHeader
        guidance={guidance}
        myUserId={myUserId}
        meetingsCount={meetings.length}
        imgError={imgError}
        isGeneratingPdf={isGeneratingPdf}
        onImgError={() => setImgError(true)}
        onFileChange={handleFileChange}
        onUpdateDefenseDate={handleUpdateDefenseDate}
        onOpenDefenseModal={() => setIsDefenseModalOpen(true)}
        onDeleteDefenseDate={handleDeleteDefenseDate}
        onOpenMeetingsModal={() => setIsMeetingModalOpen(true)}
        onDownloadReport={handleDownloadReport}
        onPreviewReport={handlePreviewReport}
        onOpenCreateTaskModal={() =>
          handleOpenCreateTask(columns && columns.length > 0 ? (columns[0].slug as TaskStatus) : 'pending')
        }
        onOpenCoadvisorModal={() => setIsCoadvisorModalOpen(true)}
        onOpenNotificationModal={() => setIsNotificationModalOpen(true)}
        onOpenGuide={tour.openTour}
      />

      {!isAdvisor && (
        <StudentNotificationBanner
          onOpenAllNotifications={() => setIsStudentNotifsModalOpen(true)}
        />
      )}

      <StudentProgressOverview
        tasks={tasks}
        columns={columns}
        meetings={meetings}
        onTaskClick={handleTaskClick}
        onOpenCreateTask={() =>
          handleOpenCreateTask(columns && columns.length > 0 ? (columns[0].slug as TaskStatus) : 'pending')
        }
        onOpenMeetingsModal={() => setIsMeetingModalOpen(true)}
      />

      <KanbanBoard
        tasks={tasks}
        columns={columns}
        isAdvisor={isAdvisor}
        onDragEnd={handleDragEnd}
        onTaskClick={handleTaskClick}
        onOpenCreateTask={handleOpenCreateTask}
        onAddColumn={handleAddColumn}
        onDeleteColumn={handleDeleteColumn}
        onUpdateColumn={handleUpdateColumn}
        onMoveColumn={handleMoveColumn}
      />

      <GuidanceModals
        selectedTask={selectedTask}
        taskComments={taskComments}
        taskAttachments={taskAttachments}
        columns={columns}
        isCreateModalOpen={isCreateModalOpen}
        createTaskStatus={createTaskStatus}
        isMeetingModalOpen={isMeetingModalOpen}
        meetings={meetings}
        isAdvisor={isAdvisor}
        currentUserId={myUserId}
        imageSrc={imageSrc}
        isCropModalOpen={isCropModalOpen}
        isDefenseModalOpen={isDefenseModalOpen}
        guidanceDefenseDate={guidance.defense_date}
        studentName={guidance.student.name}
        guidanceTheme={guidance.theme}
        onCloseTaskDetails={() => setSelectedTask(null)}
        onUpdateTaskStatus={handleStatusChange}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onAddComment={handleAddComment}
        onUploadAttachment={handleUploadAttachment}
        onDeleteAttachment={handleDeleteAttachment}
        onCloseCreateTask={() => setIsCreateModalOpen(false)}
        onCreateTask={handleCreateTask}
        onCloseMeetings={() => setIsMeetingModalOpen(false)}
        onRequestMeeting={handleRequestMeeting}
        onUpdateMeetingStatus={handleUpdateMeetingStatus}
        onUpdateMeeting={handleUpdateMeeting}
        onDeleteMeeting={handleDeleteMeeting}
        onCloseCrop={() => {
          setIsCropModalOpen(false);
          setImageSrc(null);
        }}
        onSaveCrop={handleSaveCrop}
        onCloseDefenseModal={() => setIsDefenseModalOpen(false)}
        onSaveDefenseDate={handleSaveDefenseDate}
        onDeleteDefenseDate={handleDeleteDefenseDate}
        isCoadvisorModalOpen={isCoadvisorModalOpen}
        guidanceCoadvisor={guidance.coadvisor}
        onCloseCoadvisorModal={() => setIsCoadvisorModalOpen(false)}
        onSaveCoadvisor={handleSaveCoadvisor}
        onDeleteCoadvisor={handleDeleteCoadvisor}
      />

      <SendNotificationModal
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
        guidances={[guidance]}
        initialStudentId={guidance.student?.id}
        initialTargetType="individual"
      />

      <StudentNotificationsModal
        isOpen={isStudentNotifsModalOpen}
        onClose={() => setIsStudentNotifsModalOpen(false)}
      />

      {tourId && (
        <GuidedTour
          tour={TOURS[tourId]}
          isOpen={tour.isOpen}
          mandatory={tour.mandatory}
          onFinish={tour.finishTour}
          onClose={tour.closeTour}
        />
      )}
    </div>
  );
}