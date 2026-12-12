import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  Play,
  Pause,
  RotateCcw,
  FileText,
  Layers,
  Search,
  Pin,
  Download,
  Upload,
  CheckSquare,
  Sparkles,
  Calendar,
} from "lucide-react";
import "./App.css";
import { Toast, type ToastState } from "./components/Toast";
import { usePomodoro, type PomodoroMode } from "./hooks/usePomodoro";
import { readStoredJson, writeStoredJson } from "./storage";
import {
  taskSchema,
  noteSchema,
  workspaceSchema,
  type Category,
  type Note,
  type Priority,
  type Task,
} from "./types";
import { z } from "zod";

const DEFAULT_NOTES: Note[] = [
  {
    id: "welcome-note",
    title: "Notas aqui",
    content:
      "- Backend: Python + FastAPI + WebSockets\n- Frontend: Tauri + React + Avatar VRM/Live2D\n- Memória: ChromaDB + SQLite\n- Voz: Faster-Whisper (STT) + Kokoro/ElevenLabs (TTS)\n\nPróximo passo: Conectar este JSON de tarefas ao agente em Python.",
    category: "Projeto IA",
    pinned: true,
    updatedAt: new Date().toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  },
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => {
    return readStoredJson("pulsedesk_tasks_v3", [], z.array(taskSchema));
  });

  const [notes, setNotes] = useState<Note[]>(() => {
    return readStoredJson(
      "pulsedesk_notes_v3",
      DEFAULT_NOTES,
      z.array(noteSchema),
    );
  });

  const [activeNoteId, setActiveNoteId] = useState<string>(
    () => notes[0]?.id || "",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [taskFilter, setTaskFilter] = useState<string>("Todas");

  const [newText, setNewText] = useState("");
  const [newTime, setNewTime] = useState("09:00");
  const [newCategory, setNewCategory] = useState<Category>("Trabalho");
  const [newPriority, setNewPriority] = useState<Priority>("Média");

  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const {
    mode: pomodoroMode,
    formattedTime,
    isRunning,
    sessionsCompleted,
    setIsRunning,
    switchMode,
    reset,
  } = usePomodoro();

  useEffect(() => {
    if (!writeStoredJson("pulsedesk_tasks_v3", tasks)) {
      setToast({ message: "Não foi possível salvar as tarefas.", tone: "error" });
    }
  }, [tasks]);

  useEffect(() => {
    if (!writeStoredJson("pulsedesk_notes_v3", notes)) {
      setToast({ message: "Não foi possível salvar as notas.", tone: "error" });
    }
  }, [notes]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    const updated = [
      ...tasks,
      {
        id: crypto.randomUUID(),
        text: newText,
        time: newTime,
        completed: false,
        category: newCategory,
        priority: newPriority,
      },
    ].sort((a, b) => a.time.localeCompare(b.time));
    setTasks(updated);
    setNewText("");
  };

  const toggleTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    );
  };

  const deleteTask = (id: string) => {
    if (activeTaskId === id) setActiveTaskId(null);
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const clearCompletedTasks = () => {
    setTasks(tasks.filter((t) => !t.completed));
  };

  const createNote = () => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: "Nova Nota",
      content: "",
      category: "Trabalho",
      pinned: false,
      updatedAt: new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
  };

  const updateActiveNote = (fields: Partial<Note>) => {
    setNotes(
      notes.map((n) =>
        n.id === activeNoteId
          ? {
              ...n,
              ...fields,
              updatedAt: new Date().toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
              }),
            }
          : n,
      ),
    );
  };

  const deleteNote = (id: string) => {
    const remaining = notes.filter((n) => n.id !== id);
    setNotes(remaining);
    if (activeNoteId === id) {
      setActiveNoteId(remaining[0]?.id || "");
    }
  };

  const exportWorkspace = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      tasks,
      notes,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pulsedesk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setToast({
      message: "Backup JSON exportado com sucesso.",
      tone: "success",
    });
  };

  const importWorkspace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = workspaceSchema.parse(
          JSON.parse(event.target?.result as string),
        );
        if (
          !window.confirm(
            `Importar ${parsed.tasks.length} tarefas e ${parsed.notes.length} notas? Os dados atuais serão substituídos.`,
          )
        ) {
          e.target.value = "";
          return;
        }
        setTasks(parsed.tasks);
        setNotes(parsed.notes);
        setActiveNoteId(parsed.notes[0]?.id || "");
        setToast({
          message: "Workspace importado com sucesso.",
          tone: "success",
        });
      } catch (error) {
        setToast({
          message:
            error instanceof z.ZodError
              ? "O arquivo possui dados inválidos."
              : "Arquivo JSON inválido.",
          tone: "error",
        });
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  };

  const filteredTasks = useMemo(() => {
    return taskFilter === "Todas"
      ? tasks
      : tasks.filter((t) => t.category === taskFilter);
  }, [tasks, taskFilter]);

  const sortedAndFilteredNotes = useMemo(() => {
    return notes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          n.content.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notes, searchQuery]);

  const activeNote = notes.find((n) => n.id === activeNoteId);
  const activeTask = tasks.find((t) => t.id === activeTaskId);
  const completedPercentage = tasks.length
    ? Math.round((tasks.filter((t) => t.completed).length / tasks.length) * 100)
    : 0;

  const getCategoryBorder = (cat: Category) => {
    if (cat === "Projeto IA") return "border-l-purple-500";
    if (cat === "Trabalho") return "border-l-sky-400";
    if (cat === "Estudos") return "border-l-amber-500";
    return "border-l-emerald-400";
  };

  const getCategoryText = (cat: Category) => {
    if (cat === "Projeto IA") return "text-purple-400";
    if (cat === "Trabalho") return "text-sky-400";
    if (cat === "Estudos") return "text-amber-400";
    return "text-emerald-400";
  };

  return (
    <div className="flex flex-col h-screen bg-[#090d16] text-slate-200 font-sans">
      <Toast toast={toast} />
      {/* HEADER GLOBAL */}
      <header className="flex justify-between items-center px-5 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-5 h-5 text-sky-400" />
          <strong className="text-base tracking-wide text-slate-50">
            PULSEDESK
          </strong>
          <span className="flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-400">
            <Calendar className="w-3 h-3" />
            {new Date().toLocaleDateString("pt-BR", {
              weekday: "short",
              day: "2-digit",
              month: "short",
            })}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={exportWorkspace}
            title="Exportar tarefas e notas em JSON"
            aria-label="Exportar tarefas e notas em JSON"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exportar JSON
          </button>
          <label
            title="Importar backup JSON"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Importar
            <input
              type="file"
              accept=".json"
              onChange={importWorkspace}
              className="hidden"
              aria-label="Selecionar arquivo de backup JSON"
            />
          </label>
        </div>
      </header>

      {/* ÁREA PRINCIPAL EM 3 COLUNAS */}
      <main className="grid grid-cols-[1.15fr_260px_1.35fr] gap-4 p-4 flex-1 overflow-hidden">
        {/* COLUNA 1: AGENDA DO DIA E POMODORO */}
        <section className="flex flex-col gap-4 overflow-hidden">
          {/* Card Pomodoro */}
          <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
            <div className="flex justify-between items-center mb-2.5">
              <div className="flex gap-1.5">
                {[
                  { id: "focus", label: "Foco 25m" },
                  { id: "short", label: "Pausa 5m" },
                  { id: "long", label: "Longa 15m" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() =>
                      switchMode(m.id as PomodoroMode)
                    }
                    aria-pressed={pomodoroMode === m.id}
                    className={`px-2 py-1 rounded-md text-xs transition cursor-pointer ${
                      pomodoroMode === m.id
                        ? "bg-sky-600 text-white font-medium"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <Layers className="w-3 h-3" />
                {sessionsCompleted} sessões hoje
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div
                  className={`text-4xl font-bold font-mono leading-none ${
                    isRunning ? "text-emerald-400" : "text-slate-50"
                  }`}
                >
                  {formattedTime}
                </div>
                <div className="text-xs text-sky-400 mt-1.5 max-w-55 truncate">
                  {activeTask
                    ? `Foco: ${activeTask.text}`
                    : "Nenhum foco selecionado"}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsRunning(!isRunning)}
                  className={`px-3.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                    isRunning
                      ? "bg-yellow-500 hover:bg-yellow-400 text-slate-950"
                      : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                  }`}
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pausar
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> Iniciar
                    </>
                  )}
                </button>
                <button
                  onClick={reset}
                  aria-label="Reiniciar timer"
                  title="Reiniciar timer"
                  className="p-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Card Tarefas */}
          <div className="flex-1 flex flex-col bg-slate-900 rounded-xl p-4 border border-slate-800 overflow-hidden">
            <div className="flex justify-between items-center mb-2.5">
              <span className="text-sm font-bold text-slate-50 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-sky-400" /> ROTINA DO DIA (
                {completedPercentage}%)
              </span>
              {tasks.some((t) => t.completed) && (
                <button
                  onClick={clearCompletedTasks}
                  className="text-slate-400 hover:text-slate-200 text-xs underline cursor-pointer"
                >
                  Limpar concluídas
                </button>
              )}
            </div>

            {/* Barra de Progresso */}
            <div className="w-full h-1 bg-slate-800 rounded-full mb-3 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${completedPercentage}%` }}
              />
            </div>

            {/* Filtros */}
            <div className="flex gap-1 mb-3 flex-wrap">
              {["Todas", "Trabalho", "Projeto IA", "Estudos", "Pessoal"].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setTaskFilter(cat)}
                    className={`px-2 py-1 rounded-md text-xs transition cursor-pointer ${
                      taskFilter === cat
                        ? "bg-sky-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {cat}
                  </button>
                ),
              )}
            </div>

            {/* Form Nova Tarefa */}
            <form onSubmit={addTask} className="flex flex-col gap-1.5 mb-3">
              <div className="flex gap-1.5">
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="p-1.5 rounded-md border border-slate-700 bg-slate-950 text-white text-xs outline-none focus:border-sky-500"
                />
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as Category)}
                  className="flex-1 p-1.5 rounded-md border border-slate-700 bg-gray-800 text-gray-950 text-xs outline-none focus:border-sky-500"
                >
                  <option value="Trabalho">Trabalho</option>
                  <option value="Projeto IA">Projeto IA</option>
                  <option value="Estudos">Estudos</option>
                  <option value="Pessoal">Pessoal</option>
                </select>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as Priority)}
                  className="p-1.5 rounded-md border border-slate-700 bg-slate-800 text-gray-950 text-xs outline-none focus:border-sky-500"
                >
                  <option value="Alta">Alta</option>
                  <option value="Média">Média</option>
                  <option value="Baixa">Baixa</option>
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Nova tarefa..."
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="flex-1 px-2.5 py-2 rounded-md border border-slate-700 bg-slate-800 text-white text-sm outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  aria-label="Adicionar tarefa"
                  title="Adicionar tarefa"
                  className="px-3 py-2 rounded-md bg-sky-600 hover:bg-sky-500 text-white transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Lista de Tarefas */}
            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-lg border-l-4 transition ${getCategoryBorder(
                    task.category,
                  )} ${
                    activeTaskId === task.id ? "bg-blue-950" : "bg-slate-800"
                  } ${task.completed ? "opacity-50" : "opacity-100"}`}
                >
                  <div
                    onClick={() => toggleTask(task.id)}
                    className="flex items-center gap-2 cursor-pointer flex-1 overflow-hidden"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div className="overflow-hidden">
                      <div
                        className={`text-sm truncate ${task.completed ? "line-through" : ""}`}
                      >
                        {task.text}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        <span>
                          {task.time} • {task.category} •{" "}
                          <span
                            className={
                              task.priority === "Alta"
                                ? "text-red-400"
                                : "text-slate-400"
                            }
                          >
                            {task.priority}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => {
                        setActiveTaskId(task.id);
                        setIsRunning(true);
                      }}
                      aria-label={`Focar na tarefa ${task.text}`}
                      title="Focar nesta tarefa"
                      className="p-1 text-sky-400 hover:text-sky-300 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteTask(task.id)}
                      aria-label={`Excluir tarefa ${task.text}`}
                      title="Excluir tarefa"
                      className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COLUNA 2: LISTA DE NOTAS */}
        <section className="flex flex-col bg-slate-900 rounded-xl p-3.5 border border-slate-800 overflow-hidden">
          <div className="flex justify-between items-center mb-2.5">
            <span className="text-sm font-bold text-slate-50 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-purple-400" /> NOTAS (
              {notes.length})
            </span>
            <button
              onClick={createNote}
              aria-label="Criar nova nota"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-purple-700 hover:bg-purple-600 text-white text-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Nova
            </button>
          </div>

          {/* Busca */}
          <div className="relative mb-2.5">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Buscar nas notas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-7 pr-2 py-1.5 rounded-md border border-slate-700 bg-slate-800 text-slate-200 text-xs outline-none focus:border-purple-500"
            />
          </div>

          {/* Lista de Cards */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
            {sortedAndFilteredNotes.map((note) => (
              <div
                key={note.id}
                onClick={() => setActiveNoteId(note.id)}
                className={`p-2.5 rounded-lg cursor-pointer border transition ${
                  activeNoteId === note.id
                    ? "bg-slate-800 border-purple-600"
                    : "bg-[#0b1120] border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex justify-between items-center mb-1">
                  <strong className="text-xs text-slate-50 truncate">
                    {note.title || "Sem título"}
                  </strong>
                  {note.pinned && (
                    <Pin className="w-3 h-3 text-amber-400 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate mb-1.5">
                  {note.content || "Nota vazia..."}
                </p>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span className={getCategoryText(note.category)}>
                    {note.category}
                  </span>
                  <span>{note.updatedAt}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* COLUNA 3: EDITOR DE NOTA ATIVA */}
        <section className="flex flex-col bg-slate-900 rounded-xl p-4.5 border border-slate-800 overflow-hidden">
          {activeNote ? (
            <>
              <div className="flex justify-between items-center gap-2.5 pb-3 border-b border-slate-800 mb-3">
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => updateActiveNote({ title: e.target.value })}
                  placeholder="Título da nota..."
                  aria-label="Título da nota"
                  className="flex-1 bg-transparent text-slate-50 text-lg font-bold outline-none"
                />

                <select
                  value={activeNote.category}
                  onChange={(e) =>
                    updateActiveNote({ category: e.target.value as Category })
                  }
                  aria-label="Categoria da nota"
                  className="px-2 py-1 rounded-md border border-slate-700 bg-slate-800 text-gray-950 text-xs outline-none"
                >
                  <option value="Trabalho">Trabalho</option>
                  <option value="Projeto IA">Projeto IA</option>
                  <option value="Estudos">Estudos</option>
                  <option value="Pessoal">Pessoal</option>
                </select>

                <button
                  onClick={() =>
                    updateActiveNote({ pinned: !activeNote.pinned })
                  }
                  title="Fixar nota no topo"
                  aria-label={activeNote.pinned ? "Desfixar nota" : "Fixar nota no topo"}
                  aria-pressed={activeNote.pinned}
                  className={`p-1.5 rounded-md border transition cursor-pointer ${
                    activeNote.pinned
                      ? "bg-amber-950 border-amber-700 text-amber-400"
                      : "bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => deleteNote(activeNote.id)}
                  title="Excluir nota"
                  aria-label="Excluir nota"
                  className="p-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-red-400 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <textarea
                value={activeNote.content}
                onChange={(e) => updateActiveNote({ content: e.target.value })}
                placeholder="Escreva suas anotações, comandos do terminal, ideias de arquitetura ou rascunhos..."
                aria-label="Conteúdo da nota"
                className="flex-1 w-full bg-transparent text-slate-300 resize-none outline-none font-mono text-sm leading-relaxed select-text"
              />

              <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800">
                <span>Salvo localmente automaticamente</span>
                <span>{activeNote.content.length} caracteres</span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
              <FileText className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">
                Selecione uma nota ou clique em "+ Nova" para começar.
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
