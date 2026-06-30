import React, { useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Application, Stage } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { useLocation } from "wouter";

export type GroupByField = "none" | "source" | "status";

type KanbanBoardProps = {
  stages: Stage[];
  applications: Application[];
  onMoveApplication: (applicationId: number, stageId: number) => void;
  groupBy?: GroupByField;
};

function ApplicationCard({
  application,
  isDragging,
}: {
  application: Application;
  isDragging?: boolean;
}) {
  return (
    <Card
      className={`p-3 cursor-grab active:cursor-grabbing hover:border-primary/50 transition-colors ${isDragging ? "opacity-50 ring-2 ring-primary" : ""}`}
    >
      <div className="flex items-start gap-3">
        <Avatar className="w-8 h-8 flex-shrink-0">
          <AvatarImage src={application.candidate?.avatarUrl || undefined} />
          <AvatarFallback className="text-xs">
            {application.candidate?.firstName[0]}
            {application.candidate?.lastName[0]}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="font-medium text-sm truncate">
            {application.candidate?.firstName} {application.candidate?.lastName}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {application.candidate?.currentTitle || "No title"}
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded capitalize text-muted-foreground">
              {application.source}
            </span>
            <span className="text-[10px] text-muted-foreground">
              {formatDistanceToNow(new Date(application.appliedAt), {
                addSuffix: true,
              })}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

function SortableApplicationCard({ application }: { application: Application }) {
  const [, navigate] = useLocation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `app-${application.id}`,
    data: { type: "Application", application },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isDragging) navigate(`/applications/${application.id}`);
      }}
      className="mb-2 last:mb-0"
    >
      <ApplicationCard application={application} isDragging={isDragging} />
    </div>
  );
}

function StageColumn({
  stage,
  applications,
  droppableId,
}: {
  stage: Stage;
  applications: Application[];
  droppableId: string;
}) {
  const { setNodeRef } = useSortable({
    id: droppableId,
    data: { type: "Stage", stage },
  });

  return (
    <div
      ref={setNodeRef}
      className="flex flex-col bg-muted/30 rounded-lg border border-border/50 w-[300px] flex-shrink-0 max-h-full"
    >
      <div className="p-3 border-b border-border/50 flex items-center justify-between bg-card rounded-t-lg">
        <div className="flex items-center gap-2">
          {stage.color && (
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: stage.color }}
            />
          )}
          <h3 className="font-semibold text-sm">{stage.name}</h3>
        </div>
        <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full">
          {applications.length}
        </span>
      </div>
      <div className="p-2 overflow-y-auto flex-1 custom-scrollbar min-h-[120px]">
        <SortableContext items={applications.map((a) => `app-${a.id}`)}>
          {applications.map((app) => (
            <SortableApplicationCard key={app.id} application={app} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

function groupLabel(field: GroupByField, key: string): string {
  if (key === "__unknown__") return "Unspecified";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

export function KanbanBoard({
  stages,
  applications,
  onMoveApplication,
  groupBy = "none",
}: KanbanBoardProps) {
  const [activeApp, setActiveApp] = React.useState<Application | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const groups = useMemo(() => {
    if (groupBy === "none") {
      return [{ key: "__all__", label: "", apps: applications }];
    }
    const map = new Map<string, Application[]>();
    for (const a of applications) {
      const raw = (a as any)[groupBy];
      const key = raw ? String(raw) : "__unknown__";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, apps]) => ({
        key,
        label: groupLabel(groupBy, key),
        apps,
      }));
  }, [applications, groupBy]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current?.type === "Application") {
      setActiveApp(active.data.current.application);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveApp(null);

    if (!over) return;

    if (active.data.current?.type === "Application") {
      const activeApplicationId = active.data.current.application.id;

      let targetStageId: number | null = null;

      if (over.data.current?.type === "Stage") {
        targetStageId = over.data.current.stage.id;
      } else if (over.data.current?.type === "Application") {
        targetStageId = over.data.current.application.stageId;
      }

      if (
        targetStageId &&
        targetStageId !== active.data.current.application.stageId
      ) {
        onMoveApplication(activeApplicationId, targetStageId);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="h-full overflow-auto pb-4 custom-scrollbar space-y-6">
        {groups.map((group) => (
          <div key={group.key}>
            {groupBy !== "none" && (
              <div className="flex items-center gap-2 mb-2 sticky left-0">
                <h4 className="text-sm font-semibold capitalize">
                  {group.label}
                </h4>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                  {group.apps.length}
                </span>
              </div>
            )}
            <div className="flex items-start gap-4">
              {stages.map((stage) => {
                const stageApps = group.apps.filter(
                  (a) => a.stageId === stage.id,
                );
                const droppableId =
                  groupBy === "none"
                    ? `stage-${stage.id}`
                    : `stage-${stage.id}::${group.key}`;
                return (
                  <StageColumn
                    key={droppableId}
                    stage={stage}
                    applications={stageApps}
                    droppableId={droppableId}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <DragOverlay
        dropAnimation={{
          sideEffects: defaultDropAnimationSideEffects({
            styles: { active: { opacity: "0.4" } },
          }),
        }}
      >
        {activeApp ? <ApplicationCard application={activeApp} isDragging /> : null}
      </DragOverlay>
    </DndContext>
  );
}
