import { CovertAction } from '../types/game';

export const COVERT_ACTIONS: CovertAction[] = [
  {
    id: 'action_scapegoat',
    name: 'Chivo Expiatorio',
    description: 'Expulsa públicamente a un coordinador territorial para cerrar una investigación abierta. Sacrifica cohesión.',
    category: 'coverup',
    costCp: 14,
    cooldownDays: 20,
    effects: {
      suspicionDelta: -22,
      cohesionDelta: -11,
      alertDelta: -4,
    },
  },
  {
    id: 'action_judicial_pressure',
    name: 'Presión Judicial y Recusaciones',
    description: 'Despliega incidentes procesales y filtra conflictos de interés del instructor de la causa.',
    category: 'coverup',
    costCp: 22,
    cooldownDays: 25,
    effects: {
      suspicionDelta: -18,
      alertDelta: -8,
      cohesionDelta: -3,
    },
  },
  {
    id: 'action_smokescreen',
    name: 'Cortina de Humo Mediática',
    description: 'Lanza una polémica cultural incendiaria para sacar la auditoría de las portadas durante semanas.',
    category: 'coverup',
    costCp: 16,
    cooldownDays: 18,
    effects: {
      suspicionDelta: -12,
      alertDelta: 5,
      voteDelta: 0.7,
    },
  },
  {
    id: 'action_ghost_donors',
    name: 'Inyección de Caja B Express',
    description: 'Recauda liquidez inmediata mediante facturas ficticias de consultoría.',
    category: 'illegal',
    costCp: 4,
    cooldownDays: 15,
    effects: {
      cpDelta: 22,
      suspicionDelta: 15,
      alertDelta: 4,
    },
  },
  {
    id: 'action_bot_blitz',
    name: 'Enjambre Viral Clandestino',
    description: 'Ataque coordinado de bots y anuncios no declarados en distritos indecisos.',
    category: 'illegal',
    costCp: 12,
    cooldownDays: 20,
    effects: {
      voteDelta: 2.1,
      globalInfluenceDelta: 2.4,
      suspicionDelta: 13,
      alertDelta: 7,
    },
  },
  {
    id: 'action_stabilize_hq',
    name: 'Estado de Emergencia en el HQ',
    description: 'Despliega policía administrativa y subsidios de choque en tu país sede para frenar revueltas.',
    category: 'coverup',
    costCp: 24,
    cooldownDays: 24,
    minAct: 2,
    effects: {
      hqStabilityDelta: 18,
      alertDelta: 8,
      cohesionDelta: -4,
    },
  },
];
