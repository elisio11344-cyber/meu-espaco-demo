"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Field, Modal, fieldClass, primaryButtonClass } from "@/components/app/ui";
import { createId } from "@/lib/local-data";
import { planningProcessSchema } from "@/lib/planejamentos/process-schema";
import type { Planning, PlanningProcess, PlanningProcessStatus } from "@/lib/planejamentos/types";

type CollectionSetter<T> = React.Dispatch<React.SetStateAction<T[]>>;

const statusMeta: Record<PlanningProcessStatus, { label: string; icon: string; className: string }> = {
  pending: { label: "A fazer", icon: "○", className: "border-white/15 bg-[#141517] text-white" },
  in_progress: { label: "Em andamento", icon: "▶", className: "border-[#ffd600] bg-[#ffd600] text-black shadow-[0_0_35px_rgba(255,214,0,.25)]" },
  completed: { label: "Concluído", icon: "✓", className: "border-emerald-400 bg-emerald-400 text-[#06110c]" },
  blocked: { label: "Bloqueado", icon: "!", className: "border-red-400 bg-red-400 text-black" },
};

function dateKey(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function nextStatus(status: PlanningProcessStatus): PlanningProcessStatus {
  if (status === "pending") return "in_progress";
  if (status === "in_progress") return "completed";
  return "pending";
}

export function PlanningRoadmap({ plannings, setPlannings, processes, setProcesses, onCreatePlan }: {
  plannings: Planning[];
  setPlannings: CollectionSetter<Planning>;
  processes: PlanningProcess[];
  setProcesses: CollectionSetter<PlanningProcess>;
  onCreatePlan: () => void;
}) {
  const [selectedPlanningId, setSelectedPlanningId] = useState(plannings[0]?.id ?? "");
  const [editing, setEditing] = useState<PlanningProcess | null>(null);
  const [parentId, setParentId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!plannings.some((planning) => planning.id === selectedPlanningId)) setSelectedPlanningId(plannings[0]?.id ?? "");
  }, [plannings, selectedPlanningId]);

  const selected = plannings.find((planning) => planning.id === selectedPlanningId) ?? null;
  const planProcesses = useMemo(() => processes.filter((item) => item.planningId === selectedPlanningId), [processes, selectedPlanningId]);
  const levels = useMemo(() => planProcesses.filter((item) => !item.parentId).sort((a, b) => a.order - b.order), [planProcesses]);
  const completed = planProcesses.filter((item) => item.status === "completed").length;
  const progress = planProcesses.length ? Math.round(completed / planProcesses.length * 100) : 0;

  function openCreate(nextParentId?: string) {
    setEditing(null);
    setParentId(nextParentId);
    setFormOpen(true);
  }

  function openEdit(process: PlanningProcess) {
    setEditing(process);
    setParentId(process.parentId);
    setFormOpen(true);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const form = new FormData(event.currentTarget);
    const parsed = planningProcessSchema.safeParse({ title: form.get("title"), description: form.get("description"), status: form.get("status") });
    if (!parsed.success) return;
    const now = new Date().toISOString();
    if (editing) {
      setProcesses((items) => items.map((item) => item.id === editing.id ? { ...item, ...parsed.data, parentId, updatedAt: now } : item));
    } else {
      const siblings = planProcesses.filter((item) => item.parentId === parentId);
      setProcesses((items) => [...items, { id: createId("process"), planningId: selected.id, parentId, ...parsed.data, order: siblings.length, createdAt: now, updatedAt: now }]);
    }
    setFormOpen(false);
  }

  function setStatus(id: string, status: PlanningProcessStatus) {
    const now = new Date().toISOString();
    setProcesses((items) => items.map((item) => item.id === id ? { ...item, status, updatedAt: now } : item));
  }

  function remove(process: PlanningProcess) {
    if (!window.confirm(`Excluir “${process.title}” e todos os seus subprocessos?`)) return;
    const descendants = new Set([process.id]);
    let changed = true;
    while (changed) {
      changed = false;
      planProcesses.forEach((item) => {
        if (item.parentId && descendants.has(item.parentId) && !descendants.has(item.id)) { descendants.add(item.id); changed = true; }
      });
    }
    setProcesses((items) => items.filter((item) => !descendants.has(item.id)));
  }

  function addUpworkTemplate() {
    const planningId = createId("planning");
    const now = new Date().toISOString();
    const planning: Planning = {
      id: planningId, name: "Trabalho Upwork", description: "Preparar presença, aplicar para projetos e construir uma rotina de entregas.", category: "Carreira", kind: "sessions", unit: "etapas", targetAmount: 1_000, initialAmount: 0,
      startDate: dateKey(), endDate: dateKey(90), frequency: "weekly", registrationGranularity: "period", distributionMode: "custom", priority: "high", color: "#ffd600", icon: "U", status: "active", favorite: true, createdAt: now, updatedAt: now,
    };
    const levelData = [
      { title: "Definir posicionamento", description: "Escolher nicho, serviços e cliente ideal.", children: ["Escolher especialidade", "Escrever proposta de valor"] },
      { title: "Criar portfólio", description: "Transformar trabalhos anteriores em provas claras.", children: ["Selecionar fotos", "Escrever estudos de caso", "Criar página"] },
      { title: "Preparar perfil", description: "Ajustar título, descrição, valor e disponibilidade.", children: ["Revisar bio", "Definir valor por hora"] },
      { title: "Aplicar para projetos", description: "Criar uma rotina de propostas personalizadas.", children: ["Filtrar vagas", "Enviar propostas", "Acompanhar respostas"] },
      { title: "Reuniões e negociação", description: "Conduzir conversas e fechar o primeiro contrato.", children: ["Preparar roteiro", "Fazer follow-up"] },
      { title: "Entrega e evolução", description: "Entregar bem, pedir avaliação e melhorar o processo.", children: ["Enviar entrega", "Pedir avaliação", "Registrar aprendizados"] },
    ];
    const nextProcesses: PlanningProcess[] = [];
    levelData.forEach((level, index) => {
      const id = createId("process");
      nextProcesses.push({ id, planningId, title: level.title, description: level.description, status: index === 0 ? "in_progress" : "pending", order: index, createdAt: now, updatedAt: now });
      level.children.forEach((title, childIndex) => nextProcesses.push({ id: createId("subprocess"), planningId, parentId: id, title, description: "", status: "pending", order: childIndex, createdAt: now, updatedAt: now }));
    });
    setPlannings((items) => [planning, ...items]);
    setProcesses((items) => [...items, ...nextProcesses]);
    setSelectedPlanningId(planningId);
  }

  if (!selected) {
    return <section className="roadmap-empty relative mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[#08090a] px-6 py-16 text-center text-white sm:px-10">
      <div className="absolute inset-0 opacity-50 [background:radial-gradient(circle_at_50%_10%,rgba(255,214,0,.18),transparent_35%)]" />
      <div className="relative"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full border-4 border-[#ffd600] bg-black text-3xl">◎</span><p className="mt-6 text-xs font-black uppercase tracking-[.24em] text-[#ffd600]">Seu primeiro mapa</p><h2 className="mt-3 text-3xl font-black">Transforme uma ideia em caminho</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/55">Crie um plano do zero ou use o exemplo Trabalho Upwork para visualizar níveis, processos e subprocessos.</p><div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row"><button type="button" onClick={onCreatePlan} className={primaryButtonClass}>+ Criar plano</button><button type="button" onClick={addUpworkTemplate} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-black hover:border-[#ffd600] hover:text-[#ffd600]">Usar exemplo Upwork</button></div></div>
    </section>;
  }

  return <section className="mt-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[#08090a] text-white shadow-[0_35px_100px_rgba(0,0,0,.35)]">
    <header className="relative overflow-hidden border-b border-white/10 p-5 sm:p-7">
      <div className="absolute inset-0 opacity-70 [background:radial-gradient(circle_at_70%_0%,rgba(255,214,0,.2),transparent_32%),linear-gradient(120deg,transparent_35%,rgba(255,214,0,.05))]" />
      <div className="relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div><p className="text-[10px] font-black uppercase tracking-[.24em] text-[#ffd600]">Mapa de execução</p><div className="mt-2 flex flex-wrap items-center gap-3"><select aria-label="Plano selecionado" value={selectedPlanningId} onChange={(event) => setSelectedPlanningId(event.target.value)} className="max-w-full bg-transparent text-2xl font-black outline-none sm:text-4xl">{plannings.filter((planning) => planning.status !== "archived").map((planning) => <option className="bg-[#111214] text-base" value={planning.id} key={planning.id}>{planning.name}</option>)}</select><span className="rounded-full bg-white/10 px-3 py-1 text-xs font-black text-white/60">{levels.length} níveis</span></div><p className="mt-2 max-w-2xl text-sm text-white/45">{selected.description || "Organize as etapas e avance um nível de cada vez."}</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => openCreate()} className="rounded-xl bg-[#ffd600] px-4 py-3 text-sm font-black text-black">+ Novo nível</button><button type="button" onClick={onCreatePlan} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-black">+ Outro plano</button></div>
      </div>
      <div className="relative mt-6 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="flex items-center justify-between text-xs font-bold"><span>{completed} de {planProcesses.length} processos concluídos</span><strong className="text-[#ffd600]">{progress}%</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ffd600] transition-[width] duration-500" style={{ width: `${progress}%` }} /></div></div><div className="flex gap-2 text-[10px] font-black uppercase tracking-wider">{Object.entries(statusMeta).map(([key, meta]) => <span key={key} className="rounded-full bg-white/5 px-2.5 py-1.5 text-white/45"><i className="mr-1 text-[#ffd600]">{meta.icon}</i>{planProcesses.filter((item) => item.status === key).length}</span>)}</div></div>
    </header>

    {levels.length === 0 ? <div className="p-12 text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full border-2 border-dashed border-[#ffd600]/60 text-2xl text-[#ffd600]">＋</span><h3 className="mt-5 text-xl font-black">O caminho ainda está vazio</h3><p className="mt-2 text-sm text-white/45">Adicione o primeiro nível para começar a organizar este plano.</p><button type="button" onClick={() => openCreate()} className="mt-5 rounded-xl bg-[#ffd600] px-5 py-3 text-sm font-black text-black">Adicionar primeiro nível</button></div> : <>
      <div className="space-y-4 p-4 md:hidden">{levels.map((level, index) => <div key={level.id} className="relative pl-12"><div className="absolute left-5 top-0 h-[calc(100%+1rem)] w-px bg-gradient-to-b from-[#ffd600] to-white/10"/><span className="absolute left-0 top-5 grid h-10 w-10 place-items-center rounded-full bg-[#ffd600] text-sm font-black text-black">{index + 1}</span><LevelCard level={level} subprocesses={planProcesses.filter((item) => item.parentId === level.id).sort((a, b) => a.order - b.order)} onCreateChild={() => openCreate(level.id)} onEdit={openEdit} onRemove={remove} onStatus={setStatus} /></div>)}</div>
      <DesktopTrail levels={levels} processes={planProcesses} onCreateChild={openCreate} onEdit={openEdit} onRemove={remove} onStatus={setStatus} />
    </>}

    <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Editar processo" : parentId ? "Novo subprocesso" : "Novo nível"} description={parentId ? "Este item ficará dentro do processo selecionado." : "Cada nível representa uma etapa principal do seu plano."}>
      <form onSubmit={save} className="grid gap-4">
        <Field label="Nome"><input className={fieldClass} name="title" required minLength={2} maxLength={100} defaultValue={editing?.title} placeholder={parentId ? "Ex.: Selecionar fotos" : "Ex.: Criar portfólio"} /></Field>
        <Field label="Descrição" hint="Opcional"><textarea className={fieldClass} name="description" maxLength={500} rows={3} defaultValue={editing?.description} placeholder="O que precisa acontecer nesta etapa?" /></Field>
        <Field label="Situação"><select className={fieldClass} name="status" defaultValue={editing?.status ?? "pending"}>{Object.entries(statusMeta).map(([value, meta]) => <option value={value} key={value}>{meta.label}</option>)}</select></Field>
        <button className={primaryButtonClass}>{editing ? "Salvar alterações" : "Adicionar ao mapa"}</button>
      </form>
    </Modal>
  </section>;
}

function DesktopTrail({ levels, processes, onCreateChild, onEdit, onRemove, onStatus }: { levels: PlanningProcess[]; processes: PlanningProcess[]; onCreateChild: (id: string) => void; onEdit: (process: PlanningProcess) => void; onRemove: (process: PlanningProcess) => void; onStatus: (id: string, status: PlanningProcessStatus) => void }) {
  const height = Math.max(620, levels.length * 230 + 110);
  const points = levels.map((_, index) => ({ x: index % 2 === 0 ? 29 : 71, y: 95 + index * 230 }));
  const path = points.map((point, index) => index === 0 ? `M ${point.x * 10} ${point.y}` : `C ${points[index - 1].x * 10} ${point.y - 100}, ${point.x * 10} ${point.y - 100}, ${point.x * 10} ${point.y}`).join(" ");
  return <div className="relative hidden overflow-hidden md:block" style={{ height }}>
    <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]" />
    <svg aria-hidden="true" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d={path} fill="none" stroke="rgba(255,214,0,.18)" strokeWidth="18" strokeLinecap="round"/><path d={path} fill="none" stroke="#ffd600" strokeWidth="3" strokeDasharray="10 12" strokeLinecap="round"/></svg>
    {levels.map((level, index) => { const point = points[index]; return <div key={level.id} className="absolute w-[min(430px,42vw)] -translate-x-1/2 -translate-y-1/2" style={{ left: `${point.x}%`, top: point.y }}><div className="absolute left-1/2 top-1/2 -z-10 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffd600]/10 blur-3xl"/><span className="absolute -top-5 left-1/2 z-10 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full border-4 border-[#08090a] bg-[#ffd600] text-sm font-black text-black shadow-[0_0_28px_rgba(255,214,0,.38)]">{index + 1}</span><LevelCard level={level} subprocesses={processes.filter((item) => item.parentId === level.id).sort((a, b) => a.order - b.order)} onCreateChild={() => onCreateChild(level.id)} onEdit={onEdit} onRemove={onRemove} onStatus={onStatus} /></div>; })}
    <div className="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full border border-[#ffd600]/30 bg-[#ffd600]/10 px-5 py-2 text-xs font-black uppercase tracking-[.18em] text-[#ffd600]">Próxima conquista</div>
  </div>;
}

function LevelCard({ level, subprocesses, onCreateChild, onEdit, onRemove, onStatus }: { level: PlanningProcess; subprocesses: PlanningProcess[]; onCreateChild: () => void; onEdit: (process: PlanningProcess) => void; onRemove: (process: PlanningProcess) => void; onStatus: (id: string, status: PlanningProcessStatus) => void }) {
  const meta = statusMeta[level.status];
  const childDone = subprocesses.filter((child) => child.status === "completed").length;
  return <article className={`rounded-[1.5rem] border bg-[#111214]/95 p-4 shadow-[0_22px_55px_rgba(0,0,0,.35)] backdrop-blur ${level.status === "in_progress" ? "border-[#ffd600]" : "border-white/10"}`}>
    <div className="flex items-start gap-3"><button type="button" onClick={() => onStatus(level.id, nextStatus(level.status))} title="Avançar situação" className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border text-lg font-black transition hover:scale-105 ${meta.className}`}>{meta.icon}</button><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="text-[9px] font-black uppercase tracking-[.18em] text-[#ffd600]">{meta.label}</p><h3 className="mt-1 text-lg font-black leading-tight">{level.title}</h3></div><div className="flex gap-1"><button type="button" onClick={() => onEdit(level)} className="rounded-lg px-2 py-1 text-xs text-white/45 hover:bg-white/10 hover:text-white" aria-label={`Editar ${level.title}`}>✎</button><button type="button" onClick={() => onRemove(level)} className="rounded-lg px-2 py-1 text-xs text-white/35 hover:bg-red-500/15 hover:text-red-400" aria-label={`Excluir ${level.title}`}>×</button></div></div>{level.description && <p className="mt-2 text-xs leading-5 text-white/45">{level.description}</p>}</div></div>
    <div className="mt-4 border-t border-white/8 pt-3"><div className="mb-2 flex items-center justify-between"><p className="text-[9px] font-black uppercase tracking-[.16em] text-white/35">Subprocessos · {childDone}/{subprocesses.length}</p><button type="button" onClick={onCreateChild} className="text-[10px] font-black text-[#ffd600]">+ Adicionar</button></div><div className="space-y-1.5">{subprocesses.map((child) => <div key={child.id} className="group flex items-center gap-2 rounded-xl bg-white/[.04] p-2"><button type="button" onClick={() => onStatus(child.id, nextStatus(child.status))} className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-black ${statusMeta[child.status].className}`}>{statusMeta[child.status].icon}</button><button type="button" onClick={() => onEdit(child)} className={`min-w-0 flex-1 truncate text-left text-xs font-bold ${child.status === "completed" ? "text-white/35 line-through" : "text-white/75"}`}>{child.title}</button><button type="button" onClick={() => onRemove(child)} className="px-1 text-white/20 opacity-0 group-hover:opacity-100" aria-label={`Excluir ${child.title}`}>×</button></div>)}{subprocesses.length === 0 && <button type="button" onClick={onCreateChild} className="w-full rounded-xl border border-dashed border-white/10 py-2 text-[10px] font-bold text-white/30 hover:border-[#ffd600]/50 hover:text-[#ffd600]">Quebre este nível em passos menores</button>}</div></div>
  </article>;
}
