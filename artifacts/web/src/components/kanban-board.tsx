import React, { useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects,
  CollisionDetection,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Application, Stage } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  GripVertical,
  Pencil,
  Plus,
  Trash2,
  ArrowUpDown,
  SlidersHorizontal,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useLocation } from "wouter";

export type GroupByField = "none" | "source" | "status";

export type ApplicationSort =
  | "manual"
  | "applied_newest"
  | "applied_oldest"
  | "ai_score"
  | "name"
  | "rating";

const APP_SORT_LABELS: Record<ApplicationSort, string> = {
  manual: "Manual order",
  applied_newest: "Newest applied",
  applied_oldest: "Oldest applied",
  ai_score: "AI score",
  name: "Name (A-Z)",
  rating: "Rating",
};

export type CardFieldKey =
  | "source"
  | "appliedTime"
  | "aiScore"
  | "screeningFlag";

const CARD_FIELDS: { key: CardFieldKey; label: string }[] = [
  { key: "source", label: "Source" },
  { key: "appliedTime", label: "Applied time" },
  { key: "aiScore", label: "AI score" },
  { key: "screeningFlag", label: "Screening flag" },
];

type CardFields = Record<CardFieldKey, boolean>;

const DEFAULT_CARD_FIELDS: CardFields = {
  source: true,
  appliedTime: true,
  aiScore: true,
  screeningFlag: true,
};

export type StageEdit = {
  name?: string;
  color?: string;
  notifyOnMove?: boolean;
};

type KanbanBoardProps = {
  stages: Stage[];
  applications: Application[];
  onMoveApplication: (applicationId: number, stageId: number) => void;
  groupBy?: GroupByField;
  onReorderStages?: (orderedStageIds: number[]) => void;
  onUpdateStage?: (stageId: number, data: StageEdit) => void;
  onCreateStage?: (data: { name: string; color: string }) => void;
  onDeleteStage?: (stageId: number) => void;
  // Persists manual within-stage candidate ordering. When omitted, cards can
  // still be dragged across stages but not manually ordered within one.
  onReorderApplications?: (stageId: number, orderedIds: number[]) => void;
  // Scopes localStorage view preferences (sort / card fields / hidden columns)
  // per job so each board remembers its own layout.
  prefsKey?: string | number;
};

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function sortApplications(
  apps: Application[],
  sort: ApplicationSort,
): Application[] {
  if (sort === "manual") return apps;
  const arr = [...apps];
  switch (sort) {
    case "applied_newest":
      arr.sort(
        (a, b) =>
          new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime(),
      );
      break;
    case "applied_oldest":
      arr.sort(
        (a, b) =>
          new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime(),
      );
      break;
    case "ai_score":
      arr.sort((a, b) => (b.aiScore ?? -1) - (a.aiScore ?? -1));
      break;
    case "name":
      arr.sort((a, b) => {
        const an = `${a.candidate?.firstName ?? ""} ${a.candidate?.lastName ?? ""}`;
        const bn = `${b.candidate?.firstName ?? ""} ${b.candidate?.lastName ?? ""}`;
        return an.localeCompare(bn);
      });
      break;
    case "rating":
      arr.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
      break;
  }
  return arr;
}

const STAGE_COLORS = [
  "#64748b",
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f59e0b",
  "#10b981",
  "#14b8a6",
  "#0ea5e9",
  "#ef4444",
];

function ApplicationCard({
  application,
  isDragging,
  overlay,
  fields = DEFAULT_CARD_FIELDS,
}: {
  application: Application;
  isDragging?: boolean;
  overlay?: boolean;
  fields?: CardFields;
}) {
  const showMetaRow = fields.source || fields.appliedTime;
  const hasAiScore =
    application.aiScore !== null && application.aiScore !== undefined;
  const showSignalRow =
    (fields.screeningFlag && !!application.screeningFlag) ||
    (fields.aiScore && hasAiScore);

  return (
    <Card
      className={`p-3 cursor-grab active:cursor-grabbing hover:border-primary/50 transition-all duration-200 ${isDragging ? "opacity-40" : ""} ${overlay ? "shadow-lg ring-2 ring-primary rotate-2 scale-[1.03] cursor-grabbing" : "hover:shadow-sm"}`}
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

          {showMetaRow && (
            <div className="flex items-center justify-between mt-2 gap-2">
              {fields.source ? (
                <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded capitalize text-muted-foreground">
                  {application.source}
                </span>
              ) : (
                <span />
              )}
              {fields.appliedTime && (
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(application.appliedAt), {
                    addSuffix: true,
                  })}
                </span>
              )}
            </div>
          )}

          {showSignalRow && (
            <div className="flex items-center gap-1.5 mt-2">
              {fields.screeningFlag && application.screeningFlag && (
                <ScreeningTag flag={application.screeningFlag} />
              )}
              {fields.aiScore && hasAiScore && (
                <span className="text-[10px] font-medium text-primary">
                  AI {application.aiScore}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function ScreeningTag({ flag }: { flag: string }) {
  const map: Record<string, string> = {
    recommended: "bg-green-100 text-green-700 border-green-200",
    review: "bg-amber-100 text-amber-800 border-amber-200",
    unlikely: "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <span
      className={`px-1.5 py-0.5 rounded text-[10px] font-medium border capitalize ${
        map[flag] ?? "bg-gray-100 text-gray-700 border-gray-200"
      }`}
    >
      {flag}
    </span>
  );
}

function SortableApplicationCard({
  application,
  fields,
}: {
  application: Application;
  fields: CardFields;
}) {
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
      <ApplicationCard
        application={application}
        isDragging={isDragging}
        fields={fields}
      />
    </div>
  );
}

function StageEditor({
  stage,
  onUpdateStage,
  onDeleteStage,
  canDelete,
}: {
  stage: Stage;
  onUpdateStage: (stageId: number, data: StageEdit) => void;
  onDeleteStage?: (stageId: number) => void;
  canDelete: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [name, setName] = React.useState(stage.name);
  const [color, setColor] = React.useState(stage.color || "#6366f1");
  const [notifyOnMove, setNotifyOnMove] = React.useState(
    stage.notifyOnMove ?? true,
  );

  React.useEffect(() => {
    if (open) {
      setName(stage.name);
      setColor(stage.color || "#6366f1");
      setNotifyOnMove(stage.notifyOnMove ?? true);
    }
  }, [open, stage.name, stage.color, stage.notifyOnMove]);

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const data: StageEdit = {};
    if (trimmed !== stage.name) data.name = trimmed;
    if (color !== (stage.color || "#6366f1")) data.color = color;
    if (notifyOnMove !== (stage.notifyOnMove ?? true)) {
      data.notifyOnMove = notifyOnMove;
    }
    if (
      data.name !== undefined ||
      data.color !== undefined ||
      data.notifyOnMove !== undefined
    ) {
      onUpdateStage(stage.id, data);
    }
    setOpen(false);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            className="text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded"
            aria-label="Edit stage"
            title="Edit stage"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64" align="end">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={`stage-name-${stage.id}`}>Stage name</Label>
              <Input
                id={`stage-name-${stage.id}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                }}
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-1.5">
                {STAGE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      color.toLowerCase() === c.toLowerCase()
                        ? "ring-2 ring-offset-2 ring-foreground scale-110"
                        : "hover:scale-110"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Use color ${c}`}
                  />
                ))}
                <label
                  className="w-6 h-6 rounded-full border border-dashed border-border flex items-center justify-center cursor-pointer overflow-hidden"
                  title="Custom color"
                  style={{ backgroundColor: color }}
                >
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="opacity-0 w-0 h-0"
                  />
                </label>
              </div>
            </div>
            <div className="flex items-start justify-between gap-3 pt-1">
              <div className="space-y-0.5">
                <Label htmlFor={`stage-notify-${stage.id}`}>
                  Notify candidate on move
                </Label>
                <p className="text-xs text-muted-foreground">
                  Email candidates when moved into this stage
                </p>
              </div>
              <Switch
                id={`stage-notify-${stage.id}`}
                checked={notifyOnMove}
                onCheckedChange={setNotifyOnMove}
              />
            </div>
            <div className="flex items-center justify-between pt-1">
              {canDelete && onDeleteStage ? (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setConfirmOpen(true);
                  }}
                  className="text-destructive hover:text-destructive/80 text-sm flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={save}
                disabled={!name.trim()}
                className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50"
              >
                Save
              </button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {onDeleteStage && (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{stage.name}" stage?</AlertDialogTitle>
              <AlertDialogDescription>
                Candidates currently in this stage will be moved to another
                stage. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onDeleteStage(stage.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}

function StageColumn({
  stage,
  applications,
  droppableId,
  isOver,
  fields,
}: {
  stage: Stage;
  applications: Application[];
  droppableId: string;
  isOver?: boolean;
  fields: CardFields;
}) {
  const { setNodeRef } = useDroppable({
    id: droppableId,
    data: { type: "Stage", stage },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border w-[300px] flex-shrink-0 max-h-full transition-colors duration-200 ${
        isOver
          ? "bg-primary/5 border-primary/40 ring-2 ring-primary/30"
          : "bg-muted/30 border-border/50"
      }`}
    >
      <div className="p-3 border-b border-border/50 flex items-center justify-between bg-card rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          {stage.color && (
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: stage.color }}
            />
          )}
          <h3 className="font-semibold text-sm truncate">{stage.name}</h3>
        </div>
        <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full flex-shrink-0">
          {applications.length}
        </span>
      </div>
      <div className="p-2 overflow-y-auto flex-1 custom-scrollbar min-h-[150px]">
        <SortableContext items={applications.map((a) => `app-${a.id}`)}>
          {applications.length ? (
            applications.map((app) => (
              <SortableApplicationCard
                key={app.id}
                application={app}
                fields={fields}
              />
            ))
          ) : (
            <div
              className={`h-full min-h-[120px] flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground transition-all duration-200 ${isOver ? "border-primary/50 bg-primary/5 text-primary scale-[1.01]" : "border-border/60"}`}
            >
              {isOver ? "Drop here" : "No candidates"}
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  );
}

function ManageableStageColumn({
  stage,
  applications,
  isOver,
  onUpdateStage,
  onDeleteStage,
  canDelete,
  fields,
}: {
  stage: Stage;
  applications: Application[];
  isOver?: boolean;
  onUpdateStage: (stageId: number, data: StageEdit) => void;
  onDeleteStage?: (stageId: number) => void;
  canDelete: boolean;
  fields: CardFields;
}) {
  const {
    attributes,
    listeners,
    setNodeRef: setSortRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `stagecol-${stage.id}`,
    data: { type: "StageColumn", stage },
  });

  const { setNodeRef: setDropRef } = useDroppable({
    id: `stage-${stage.id}`,
    data: { type: "Stage", stage },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setSortRef}
      style={style}
      className={`flex flex-col rounded-xl border w-[300px] flex-shrink-0 max-h-full transition-colors duration-200 ${
        isDragging ? "opacity-50" : ""
      } ${
        isOver
          ? "bg-primary/5 border-primary/40 ring-2 ring-primary/30"
          : "bg-muted/30 border-border/50"
      }`}
    >
      <div className="p-3 border-b border-border/50 flex items-center justify-between bg-card rounded-t-xl gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            className="text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
            aria-label="Drag to reorder stage"
            title="Drag to reorder"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-4 h-4" />
          </button>
          {stage.color && (
            <div
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: stage.color }}
            />
          )}
          <h3 className="font-semibold text-sm truncate">{stage.name}</h3>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full">
            {applications.length}
          </span>
          <StageEditor
            stage={stage}
            onUpdateStage={onUpdateStage}
            onDeleteStage={onDeleteStage}
            canDelete={canDelete}
          />
        </div>
      </div>
      <div
        ref={setDropRef}
        className="p-2 overflow-y-auto flex-1 custom-scrollbar min-h-[150px]"
      >
        <SortableContext items={applications.map((a) => `app-${a.id}`)}>
          {applications.length ? (
            applications.map((app) => (
              <SortableApplicationCard
                key={app.id}
                application={app}
                fields={fields}
              />
            ))
          ) : (
            <div
              className={`h-full min-h-[120px] flex items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground transition-all duration-200 ${isOver ? "border-primary/50 bg-primary/5 text-primary scale-[1.01]" : "border-border/60"}`}
            >
              {isOver ? "Drop here" : "No candidates"}
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  );
}

function AddStageColumn({
  onCreateStage,
}: {
  onCreateStage: (data: { name: string; color: string }) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [color, setColor] = React.useState(STAGE_COLORS[1]);

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreateStage({ name: trimmed, color });
    setName("");
    setColor(STAGE_COLORS[1]);
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setName("");
          setColor(STAGE_COLORS[1]);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/70 w-[260px] flex-shrink-0 min-h-[150px] text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-muted/30 transition-colors gap-2">
          <Plus className="w-5 h-5" />
          <span className="text-sm font-medium">Add stage</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="new-stage-name">Stage name</Label>
            <Input
              id="new-stage-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") create();
              }}
              placeholder="e.g. Take-home"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-1.5">
              {STAGE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    color.toLowerCase() === c.toLowerCase()
                      ? "ring-2 ring-offset-2 ring-foreground scale-110"
                      : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Use color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={create}
              disabled={!name.trim()}
              className="bg-primary text-primary-foreground px-3 py-1.5 rounded-md text-sm font-medium disabled:opacity-50"
            >
              Add stage
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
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
  onReorderStages,
  onUpdateStage,
  onCreateStage,
  onDeleteStage,
  onReorderApplications,
  prefsKey = "default",
}: KanbanBoardProps) {
  const [activeApp, setActiveApp] = React.useState<Application | null>(null);
  const [activeStage, setActiveStage] = React.useState<Stage | null>(null);
  const [overId, setOverId] = React.useState<string | null>(null);

  const sortStorageKey = `talentflow_board_candsort_${prefsKey}`;
  const fieldsStorageKey = `talentflow_board_cardfields_${prefsKey}`;
  const hiddenStorageKey = `talentflow_board_hiddenstages_${prefsKey}`;

  const [candidateSort, setCandidateSort] = React.useState<ApplicationSort>(
    () => {
      if (typeof window === "undefined") return "manual";
      const raw = window.localStorage.getItem(sortStorageKey);
      return raw && raw in APP_SORT_LABELS
        ? (raw as ApplicationSort)
        : "manual";
    },
  );
  const [cardFields, setCardFields] = React.useState<CardFields>(() =>
    readJson(fieldsStorageKey, DEFAULT_CARD_FIELDS),
  );
  const [hiddenStageIds, setHiddenStageIds] = React.useState<number[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(hiddenStorageKey);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const updateSort = (value: ApplicationSort) => {
    setCandidateSort(value);
    window.localStorage.setItem(sortStorageKey, value);
  };
  const toggleCardField = (key: CardFieldKey) => {
    setCardFields((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      window.localStorage.setItem(fieldsStorageKey, JSON.stringify(next));
      return next;
    });
  };
  const toggleStageHidden = (stageId: number) => {
    setHiddenStageIds((prev) => {
      const next = prev.includes(stageId)
        ? prev.filter((id) => id !== stageId)
        : [...prev, stageId];
      window.localStorage.setItem(hiddenStorageKey, JSON.stringify(next));
      return next;
    });
  };

  const visibleStages = useMemo(
    () => stages.filter((s) => !hiddenStageIds.includes(s.id)),
    [stages, hiddenStageIds],
  );

  // Stage management (reorder, edit, add, delete) is available in the default,
  // ungrouped board view where each stage appears exactly once.
  const canManageStages =
    groupBy === "none" &&
    !!onReorderStages &&
    !!onUpdateStage &&
    !!onCreateStage &&
    !!onDeleteStage;

  // Manual within-stage reordering only makes sense in the canonical view: no
  // grouping (each stage rendered once) and manual sort selected.
  const canReorderCards =
    groupBy === "none" && candidateSort === "manual" && !!onReorderApplications;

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

  const collisionDetection: CollisionDetection = React.useCallback((args) => {
    const activeType = args.active.data.current?.type;
    const containers = args.droppableContainers.filter((c) => {
      const t = c.data.current?.type;
      if (activeType === "StageColumn") return t === "StageColumn";
      return t === "Stage" || t === "Application";
    });
    return closestCorners({ ...args, droppableContainers: containers });
  }, []);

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

  const appColumnDroppableId = React.useCallback(
    (app: Application): string => {
      if (groupBy === "none") return `stage-${app.stageId}`;
      const raw = (app as any)[groupBy];
      const key = raw ? String(raw) : "__unknown__";
      return `stage-${app.stageId}::${key}`;
    },
    [groupBy],
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current?.type === "Application") {
      setActiveApp(active.data.current.application);
    } else if (active.data.current?.type === "StageColumn") {
      setActiveStage(active.data.current.stage);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (active.data.current?.type === "StageColumn") return;
    if (!over) {
      setOverId(null);
      return;
    }
    if (over.data.current?.type === "Stage") {
      setOverId(String(over.id));
    } else if (over.data.current?.type === "Application") {
      setOverId(appColumnDroppableId(over.data.current.application));
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const wasStageDrag = active.data.current?.type === "StageColumn";
    setActiveApp(null);
    setActiveStage(null);
    setOverId(null);

    if (!over) return;

    if (wasStageDrag) {
      if (!onReorderStages) return;
      if (over.data.current?.type !== "StageColumn") return;
      const activeStageId = active.data.current?.stage.id as number;
      const overStageId = over.data.current?.stage.id as number;
      if (activeStageId === overStageId) return;
      const ids = stages.map((s) => s.id);
      const from = ids.indexOf(activeStageId);
      const to = ids.indexOf(overStageId);
      if (from === -1 || to === -1) return;
      onReorderStages(arrayMove(ids, from, to));
      return;
    }

    if (active.data.current?.type === "Application") {
      const activeApplication = active.data.current.application as Application;
      const activeApplicationId = activeApplication.id;
      const sourceStageId = activeApplication.stageId;

      let targetStageId: number | null = null;

      if (over.data.current?.type === "Stage") {
        targetStageId = over.data.current.stage.id;
      } else if (over.data.current?.type === "Application") {
        targetStageId = over.data.current.application.stageId;
      }

      if (targetStageId == null) return;

      // Cross-stage move: delegate to status change (resets card to top of
      // target stage server-side).
      if (targetStageId !== sourceStageId) {
        onMoveApplication(activeApplicationId, targetStageId);
        return;
      }

      // Same-stage manual reorder.
      if (
        !canReorderCards ||
        !onReorderApplications ||
        over.data.current?.type !== "Application"
      ) {
        return;
      }
      const overApplicationId = over.data.current.application.id as number;
      if (overApplicationId === activeApplicationId) return;

      const stageApps = applications
        .filter((a) => a.stageId === sourceStageId)
        .map((a) => a.id);
      const from = stageApps.indexOf(activeApplicationId);
      const to = stageApps.indexOf(overApplicationId);
      if (from === -1 || to === -1) return;
      onReorderApplications(sourceStageId, arrayMove(stageApps, from, to));
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex items-center justify-end gap-2 mb-3">
        <Select
          value={candidateSort}
          onValueChange={(v) => updateSort(v as ApplicationSort)}
        >
          <SelectTrigger className="w-[170px] h-9">
            <ArrowUpDown className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(APP_SORT_LABELS) as ApplicationSort[]).map((key) => (
              <SelectItem key={key} value={key}>
                {APP_SORT_LABELS[key]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <button className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-input bg-background text-sm hover:bg-accent transition-colors">
              <SlidersHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
              Customize
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60">
            <div className="space-y-3">
              <div>
                <div className="text-xs font-semibold text-muted-foreground mb-2">
                  Card fields
                </div>
                <div className="space-y-2">
                  {CARD_FIELDS.map((f) => (
                    <label
                      key={f.key}
                      className="flex items-center gap-2 text-sm cursor-pointer"
                    >
                      <Checkbox
                        checked={cardFields[f.key]}
                        onCheckedChange={() => toggleCardField(f.key)}
                      />
                      {f.label}
                    </label>
                  ))}
                </div>
              </div>
              {groupBy === "none" && stages.length > 0 && (
                <div className="border-t pt-3">
                  <div className="text-xs font-semibold text-muted-foreground mb-2">
                    Stage columns
                  </div>
                  <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                    {stages.map((s) => (
                      <label
                        key={s.id}
                        className="flex items-center gap-2 text-sm cursor-pointer"
                      >
                        <Checkbox
                          checked={!hiddenStageIds.includes(s.id)}
                          onCheckedChange={() => toggleStageHidden(s.id)}
                        />
                        <span className="truncate">{s.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>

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
              {canManageStages ? (
                <SortableContext
                  items={visibleStages.map((s) => `stagecol-${s.id}`)}
                  strategy={horizontalListSortingStrategy}
                >
                  {visibleStages.map((stage) => {
                    const stageApps = sortApplications(
                      group.apps.filter((a) => a.stageId === stage.id),
                      candidateSort,
                    );
                    return (
                      <ManageableStageColumn
                        key={stage.id}
                        stage={stage}
                        applications={stageApps}
                        isOver={
                          activeApp != null &&
                          overId === `stage-${stage.id}` &&
                          activeApp.stageId !== stage.id
                        }
                        onUpdateStage={onUpdateStage!}
                        onDeleteStage={onDeleteStage}
                        canDelete={stages.length > 1}
                        fields={cardFields}
                      />
                    );
                  })}
                </SortableContext>
              ) : (
                visibleStages.map((stage) => {
                  const stageApps = sortApplications(
                    group.apps.filter((a) => a.stageId === stage.id),
                    candidateSort,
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
                      isOver={
                        activeApp != null &&
                        overId === droppableId &&
                        activeApp.stageId !== stage.id
                      }
                      fields={cardFields}
                    />
                  );
                })
              )}
              {canManageStages && (
                <AddStageColumn onCreateStage={onCreateStage!} />
              )}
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
        {activeApp ? (
          <ApplicationCard application={activeApp} overlay fields={cardFields} />
        ) : activeStage ? (
          <div className="flex flex-col rounded-xl border w-[300px] bg-card shadow-lg ring-2 ring-primary rotate-1">
            <div className="p-3 border-b border-border/50 flex items-center gap-2">
              {activeStage.color && (
                <div
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: activeStage.color }}
                />
              )}
              <h3 className="font-semibold text-sm">{activeStage.name}</h3>
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
