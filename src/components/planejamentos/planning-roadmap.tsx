"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Field, Modal, fieldClass, primaryButtonClass } from "@/components/app/ui";
import { createId } from "@/lib/local-data";
import { placePlanningProcess } from "@/lib/planejamentos/process-order";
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
  const [focusedProcessId, setFocusedProcessId] = useState<string | null>(null);

  useEffect(() => {
    if (!plannings.some((planning) => planning.id === selectedPlanningId)) setSelectedPlanningId(plannings[0]?.id ?? "");
  }, [plannings, selectedPlanningId]);

  const selected = plannings.find((planning) => planning.id === selectedPlanningId) ?? null;
  const planProcesses = useMemo(() => processes.filter((item) => item.planningId === selectedPlanningId), [processes, selectedPlanningId]);
  const levels = useMemo(() => planProcesses.filter((item) => !item.parentId).sort((a, b) => a.order - b.order), [planProcesses]);
  const focusedProcess = planProcesses.find((item) => item.id === focusedProcessId && !item.parentId) ?? null;
  const focusedSubprocesses = focusedProcess ? planProcesses.filter((item) => item.parentId === focusedProcess.id).sort((a, b) => a.order - b.order) : [];
  const formSiblings = planProcesses.filter((item) => item.parentId === parentId && item.id !== editing?.id).sort((a, b) => a.order - b.order);
  const completed = planProcesses.filter((item) => item.status === "completed").length;
  const progress = planProcesses.length ? Math.round(completed / planProcesses.length * 100) : 0;

  function openCreate(nextParentId?: string) {
    setFocusedProcessId(null);
    setEditing(null);
    setParentId(nextParentId);
    setFormOpen(true);
  }

  function openEdit(process: PlanningProcess) {
    setFocusedProcessId(null);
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
    const position = Number(form.get("position")) || formSiblings.length + 1;
    const now = new Date().toISOString();
    if (editing) {
      setProcesses((items) => placePlanningProcess(items, { ...editing, ...parsed.data, parentId, updatedAt: now }, position));
    } else {
      const process: PlanningProcess = { id: createId("process"), planningId: selected.id, parentId, ...parsed.data, order: 0, createdAt: now, updatedAt: now };
      setProcesses((items) => placePlanningProcess(items, process, position));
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
    if (focusedProcessId === process.id) setFocusedProcessId(null);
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
      <div className="space-y-3 p-4 md:hidden">{levels.map((level, index) => <div key={level.id} className="relative pl-12"><div className="absolute left-5 top-0 h-[calc(100%+0.75rem)] w-px bg-gradient-to-b from-[#ffd600] to-white/10"/><span className="absolute left-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-[#ffd600] text-xs font-black text-black">{index + 1}</span><LevelNode level={level} subprocesses={planProcesses.filter((item) => item.parentId === level.id)} onOpen={() => setFocusedProcessId(level.id)} onStatus={setStatus} /></div>)}</div>
      <DesktopTrail levels={levels} processes={planProcesses} onOpen={setFocusedProcessId} onStatus={setStatus} />
    </>}

    <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? "Editar processo" : parentId ? "Novo subprocesso" : "Novo nível"} description={parentId ? "Este item ficará dentro do processo selecionado." : "Cada nível representa uma etapa principal do seu plano."}>
      <form onSubmit={save} className="grid gap-4">
        <Field label="Nome"><input className={fieldClass} name="title" required minLength={2} maxLength={100} defaultValue={editing?.title} placeholder={parentId ? "Ex.: Selecionar fotos" : "Ex.: Criar portfólio"} /></Field>
        <Field label="Descrição" hint="Opcional"><textarea className={fieldClass} name="description" maxLength={500} rows={3} defaultValue={editing?.description} placeholder="O que precisa acontecer nesta etapa?" /></Field>
        <Field label="Situação"><select className={fieldClass} name="status" defaultValue={editing?.status ?? "pending"}>{Object.entries(statusMeta).map(([value, meta]) => <option value={value} key={value}>{meta.label}</option>)}</select></Field>
        <Field label={parentId ? "Posição dentro do processo" : "Posição no mapa"} hint="Escolha exatamente onde este item deve aparecer."><select className={fieldClass} name="position" defaultValue={editing ? Math.min(editing.order + 1, formSiblings.length + 1) : formSiblings.length + 1}>{Array.from({ length: formSiblings.length + 1 }, (_, index) => <option value={index + 1} key={index}>{index + 1}{index === 0 ? " · primeiro" : index === formSiblings.length ? " · último" : ` · entre ${index} e ${index + 1}`}</option>)}</select></Field>
        <button className={primaryButtonClass}>{editing ? "Salvar alterações" : "Adicionar ao mapa"}</button>
      </form>
    </Modal>

    <Modal open={Boolean(focusedProcess)} onClose={() => setFocusedProcessId(null)} title={focusedProcess?.title ?? "Detalhes do nível"} description={focusedProcess ? `Nível ${focusedProcess.order + 1} · ${statusMeta[focusedProcess.status].label}` : "Detalhes e subprocessos da missão."}>
      {focusedProcess && <div className="space-y-5">
        <div className="flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-soft)] p-4"><button type="button" onClick={() => setStatus(focusedProcess.id, nextStatus(focusedProcess.status))} className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl border text-xl font-black ${statusMeta[focusedProcess.status].className}`}>{statusMeta[focusedProcess.status].icon}</button><div><p className="text-[10px] font-black uppercase tracking-[.18em] text-[#ffd600]">Missão ampliada</p><p className="mt-1 text-sm leading-6 text-[var(--muted)]">{focusedProcess.description || "Nenhuma descrição adicionada ainda."}</p></div></div>
        <div><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Subprocessos</p><p className="mt-1 text-sm text-[var(--muted)]">{focusedSubprocesses.filter((item) => item.status === "completed").length} de {focusedSubprocesses.length} concluídos</p></div><button type="button" onClick={() => openCreate(focusedProcess.id)} className="rounded-xl bg-[#ffd600] px-3 py-2 text-xs font-black text-black">+ Adicionar</button></div>
          <div className="mt-3 space-y-2">{focusedSubprocesses.map((child) => <div key={child.id} className="group flex items-center gap-3 rounded-xl border border-[var(--border)] p-3"><button type="button" onClick={() => setStatus(child.id, nextStatus(child.status))} className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border text-xs font-black ${statusMeta[child.status].className}`}>{statusMeta[child.status].icon}</button><button type="button" onClick={() => openEdit(child)} className={`min-w-0 flex-1 text-left text-sm font-bold ${child.status === "completed" ? "text-[var(--muted)] line-through" : ""}`}>{child.title}</button><button type="button" onClick={() => remove(child)} className="rounded-lg px-2 py-1 text-[var(--muted)] hover:bg-red-500/10 hover:text-red-500" aria-label={`Excluir ${child.title}`}>×</button></div>)}{focusedSubprocesses.length === 0 && <button type="button" onClick={() => openCreate(focusedProcess.id)} className="w-full rounded-2xl border border-dashed border-[var(--border)] px-4 py-6 text-sm font-bold text-[var(--muted)] hover:border-[#ffd600] hover:text-[#ffd600]">Adicionar o primeiro subprocesso</button>}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4"><button type="button" onClick={() => openEdit(focusedProcess)} className="rounded-xl border border-[var(--border)] px-4 py-3 text-sm font-black">Editar e reposicionar</button><button type="button" onClick={() => remove(focusedProcess)} className="rounded-xl border border-red-500/20 px-4 py-3 text-sm font-black text-red-500 hover:bg-red-500/10">Excluir nível</button></div>
      </div>}
    </Modal>
  </section>;
}

function DesktopTrail({ levels, processes, onOpen, onStatus }: { levels: PlanningProcess[]; processes: PlanningProcess[]; onOpen: (id: string) => void; onStatus: (id: string, status: PlanningProcessStatus) => void }) {
  const height = Math.max(440, levels.length * 150 + 70);
  const points = levels.map((_, index) => ({ x: index % 2 === 0 ? 36 : 64, y: 70 + index * 150 }));
  const path = points.map((point, index) => index === 0 ? `M ${point.x * 10} ${point.y}` : `C ${points[index - 1].x * 10} ${point.y - 65}, ${point.x * 10} ${point.y - 65}, ${point.x * 10} ${point.y}`).join(" ");
  return <div className="relative hidden overflow-hidden md:block" style={{ height }}>
    <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]" />
    <svg aria-hidden="true" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full"><path d={path} fill="none" stroke="rgba(255,214,0,.14)" strokeWidth="10" strokeLinecap="round"/><path d={path} fill="none" stroke="#ffd600" strokeWidth="2" strokeDasharray="7 10" strokeLinecap="round"/></svg>
    {levels.map((level, index) => { const point = points[index]; return <div key={level.id} className="absolute w-[min(290px,30vw)] -translate-x-1/2 -translate-y-1/2" style={{ left: `${point.x}%`, top: point.y }}><span className="absolute -left-3 top-1/2 z-10 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-[#08090a] bg-[#ffd600] text-xs font-black text-black shadow-[0_0_20px_rgba(255,214,0,.3)]">{index + 1}</span><LevelNode level={level} subprocesses={processes.filter((item) => item.parentId === level.id)} onOpen={() => onOpen(level.id)} onStatus={onStatus} /></div>; })}
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full border border-[#ffd600]/25 bg-[#ffd600]/10 px-4 py-1.5 text-[10px] font-black uppercase tracking-[.16em] text-[#ffd600]">Próxima conquista</div>
  </div>;
}

function LevelNode({ level, subprocesses, onOpen, onStatus }: { level: PlanningProcess; subprocesses: PlanningProcess[]; onOpen: () => void; onStatus: (id: string, status: PlanningProcessStatus) => void }) {
  const meta = statusMeta[level.status];
  const childDone = subprocesses.filter((child) => child.status === "completed").length;
  const percentage = subprocesses.length ? Math.round(childDone / subprocesses.length * 100) : level.status === "completed" ? 100 : 0;
  return <article className={`group flex items-center gap-3 rounded-2xl border bg-[#111214]/95 p-3 shadow-[0_14px_36px_rgba(0,0,0,.3)] backdrop-blur transition hover:-translate-y-0.5 hover:border-[#ffd600]/60 ${level.status === "in_progress" ? "border-[#ffd600]" : "border-white/10"}`}>
    <button type="button" onClick={() => onStatus(level.id, nextStatus(level.status))} title="Avançar situação" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border text-sm font-black transition hover:scale-105 ${meta.className}`}>{meta.icon}</button>
    <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left" aria-label={`Ampliar ${level.title}`}><p className="truncate text-sm font-black">{level.title}</p><div className="mt-1.5 flex items-center gap-2"><span className="text-[9px] font-black uppercase tracking-[.14em] text-white/35">{meta.label}</span><span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><i className="block h-full rounded-full bg-[#ffd600]" style={{ width: `${percentage}%` }}/></span><span className="text-[9px] font-bold text-white/35">{childDone}/{subprocesses.length}</span></div></button>
    <button type="button" onClick={onOpen} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/5 text-xs text-white/40 transition group-hover:bg-[#ffd600] group-hover:text-black" aria-label={`Abrir detalhes de ${level.title}`}>↗</button>
  </article>;
}
