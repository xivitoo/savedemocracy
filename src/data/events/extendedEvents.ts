import { GameEvent } from '../../types/game';

export const EXTENDED_EVENTS: GameEvent[] = [
  // =========================================================
  // EVENTOS MULTIRAMA ACTO I (3 y 4 opciones + giro ideológico)
  // =========================================================
  {
    id: 'ext_housing_crisis_4way',
    tier: 'medium',
    title: 'Emergencia habitacional en áreas metropolitanas',
    description:
      'El precio de la vivienda desborda las grandes ciudades y exige una postura nítida que redefinirá el perfil de tu partido.',
    minAct: 1,
    tags: ['housing', 'economy', 'ideology'],
    weight: 10,
    cooldownDays: 42,
    options: [
      {
        id: 'housing_public_park',
        label: 'Construir parque público masivo y topar rentas',
        summary: '+2.4% voto · Eje Económico -10 · Eje Social -6 · +5 Alerta',
        effects: {
          voteDelta: 2.4,
          alertDelta: 5,
          ideologyShift: { economic: -10, social: -6 },
        },
      },
      {
        id: 'housing_deregulate_land',
        label: 'Liberalizar suelo y bajar impuestos a promotores',
        summary: '+14 CP · +1.8% voto · Eje Económico +12 · Ecología -8',
        effects: {
          cpDelta: 14,
          voteDelta: 1.8,
          ideologyShift: { economic: 12, ecology: -8 },
        },
      },
      {
        id: 'housing_green_coops',
        label: 'Impulsar cooperativas verdes y rehabilitación energética',
        summary: '+2.0% voto · +6% Cohesión · Ecología +14',
        effects: {
          voteDelta: 2.0,
          cohesionDelta: 6,
          ideologyShift: { ecology: 14, institutional: -6 },
        },
      },
      {
        id: 'housing_local_residents',
        label: 'Priorizar empadronados y limitar fondos extranjeros',
        summary: '+2.2% voto · Soberanía +12 · +4 Alerta',
        effects: {
          voteDelta: 2.2,
          alertDelta: 4,
          ideologyShift: { sovereignty: 12, social: 6 },
        },
      },
    ],
  },
  {
    id: 'ext_ai_automation_shock',
    tier: 'medium',
    title: 'Despliegue masivo de automatización e IA en oficinas',
    description:
      'Varias multinacionales anuncian sustituciones administrativas mediante IA generativa, dividiendo a sindicatos, tecnólogos y pymes.',
    minAct: 1,
    tags: ['technology', 'economy'],
    weight: 10,
    cooldownDays: 44,
    options: [
      {
        id: 'ai_tax_robots',
        label: 'Tasa a la automatización para financiar recualificación',
        summary: '+2.3% voto · Economía -8 · Tecnología -10',
        effects: {
          voteDelta: 2.3,
          ideologyShift: { economic: -8, technology: -10 },
        },
      },
      {
        id: 'ai_sovereign_accel',
        label: 'Acelerar desregulación y centros de datos propios',
        summary: '+16 CP · +1.6% voto · Tecnología +16 · Ecología -8',
        effects: {
          cpDelta: 16,
          voteDelta: 1.6,
          ideologyShift: { technology: 16, ecology: -8 },
        },
      },
      {
        id: 'ai_public_audits',
        label: 'Exigir auditoría algorítmica e institucional',
        summary: '-6 Alerta · +1.5% voto · Institucional +12 · Tecnología +6',
        effects: {
          alertDelta: -6,
          voteDelta: 1.5,
          ideologyShift: { institutional: 12, technology: 6 },
        },
      },
      {
        id: 'ai_human_shield',
        label: 'Defender cláusulas obligatorias de empleo humano',
        summary: '+8% Cohesión · +1.9% voto · Tecnología -14',
        effects: {
          cohesionDelta: 8,
          voteDelta: 1.9,
          ideologyShift: { technology: -14 },
        },
      },
    ],
  },
  {
    id: 'ext_tractor_blockade',
    tier: 'medium',
    title: 'Corte de autopistas por el sector agrario',
    description:
      'Convoyes de tractores rodean nudos logísticos protestando por costes, normativa climática y competencia exterior.',
    minAct: 1,
    tags: ['rural', 'ecology'],
    weight: 9,
    cooldownDays: 42,
    options: [
      {
        id: 'tractor_embrace',
        label: 'Unirse a la protesta contra la burocracia verde',
        summary: '+2.6% voto rural · Ecología -14 · Soberanía +10 · +6 Alerta',
        effects: {
          voteDelta: 2.6,
          alertDelta: 6,
          ideologyShift: { ecology: -14, sovereignty: 10 },
        },
      },
      {
        id: 'tractor_green_transition',
        label: 'Ofrecer primas directas por transición agroecológica',
        summary: '-12 CP · +2.1% voto · Ecología +12 · -4 Alerta',
        costCp: 12,
        effects: {
          voteDelta: 2.1,
          alertDelta: -4,
          ideologyShift: { ecology: 12 },
        },
      },
      {
        id: 'tractor_price_chain',
        label: 'Proponer precios mínimos y veto a intermediarios',
        summary: '+1.9% voto · +6% Cohesión · Economía -10',
        effects: {
          voteDelta: 1.9,
          cohesionDelta: 6,
          ideologyShift: { economic: -10 },
        },
      },
    ],
  },
  {
    id: 'ext_constitution_reform_debate',
    tier: 'medium',
    title: 'Ponencia de reforma electoral e institucional',
    description:
      'Una subcomisión parlamentaria abre el melón de cambiar el reparto territorial y la participación directa.',
    minAct: 1,
    tags: ['institutional', 'assembly'],
    weight: 9,
    cooldownDays: 48,
    triggerConditions: { minVote: 11 },
    options: [
      {
        id: 'const_citizens_assembly',
        label: 'Exigir referéndums vinculantes y listas abiertas',
        summary: '+2.4% voto · Institucional -15 · +6 Alerta',
        effects: {
          voteDelta: 2.4,
          alertDelta: 6,
          ideologyShift: { institutional: -15 },
        },
      },
      {
        id: 'const_proportional_techno',
        label: 'Blindar organismos independientes y voto técnico',
        summary: '-8 Alerta · +1.5% voto · Institucional +15',
        effects: {
          alertDelta: -8,
          voteDelta: 1.5,
          ideologyShift: { institutional: 15 },
        },
      },
      {
        id: 'const_decentralize',
        label: 'Transferir competencias fiscales a las regiones',
        summary: '+2.1% voto periférico · Soberanía -12 · -5% Cohesión central',
        effects: {
          voteDelta: 2.1,
          cohesionDelta: -5,
          ideologyShift: { sovereignty: -12 },
        },
      },
    ],
  },
  {
    id: 'ext_campus_encampment',
    tier: 'easy',
    title: 'Acampada indefinida en campus universitarios',
    description:
      'Miles de estudiantes ocupan rectorados exigiendo becas, vivienda estudiantil y desinversión en combustibles fósiles.',
    minAct: 1,
    tags: ['university', 'youth'],
    weight: 9,
    cooldownDays: 40,
    options: [
      {
        id: 'campus_support',
        label: 'Respaldar el pliego estudiantil en primera línea',
        summary: '+2.2% voto joven · Social -10 · Ecología +8 · +5 Alerta',
        effects: {
          voteDelta: 2.2,
          alertDelta: 5,
          ideologyShift: { social: -10, ecology: 8 },
        },
      },
      {
        id: 'campus_dialogue',
        label: 'Mediar con rectores sin avalar ocupaciones',
        summary: '+10 CP · -5 Alerta · +1.1% voto',
        effects: { cpDelta: 10, alertDelta: -5, voteDelta: 1.1 },
      },
      {
        id: 'campus_law_order',
        label: 'Exigir desalojo y defensa de la normalidad académica',
        summary: '+1.8% voto conservador · Social +10 · Institucional +8',
        effects: {
          voteDelta: 1.8,
          ideologyShift: { social: 10, institutional: 8 },
        },
      },
    ],
  },
  {
    id: 'ext_whistleblower_chain_1',
    tier: 'medium',
    title: 'Dossier confidencial sobre contratos públicos rivales',
    description:
      'Un funcionario anónimo te ofrece expedientes con sobrecostes millonarios del partido gobernante.',
    minAct: 1,
    tags: ['chain', 'scandal', 'covert'],
    weight: 8,
    cooldownDays: 60,
    unique: true,
    options: [
      {
        id: 'dossier_publish_raw',
        label: 'Publicar todo de golpe en rueda de prensa',
        summary: '+2.8% voto · +10 Alerta · desencadena réplica judicial',
        effects: {
          voteDelta: 2.8,
          alertDelta: 10,
          chainEventId: 'ext_whistleblower_chain_2',
        },
      },
      {
        id: 'dossier_prosecutor',
        label: 'Entregarlo formalmente en Fiscalía sin espectáculo',
        summary: '-6 Sospecha · +1.6% voto · Institucional +8',
        effects: {
          suspicionDelta: -6,
          voteDelta: 1.6,
          ideologyShift: { institutional: 8 },
        },
      },
      {
        id: 'dossier_leverage',
        label: 'Usarlo como presión privada en negociaciones',
        summary: '+26 CP · +12 Sospecha (35% riesgo filtración)',
        riskPercent: 35,
        effects: { cpDelta: 26, suspicionDelta: 12 },
        failEffects: { suspicionDelta: 22, alertDelta: 12, voteDelta: -1.4 },
      },
    ],
  },
  {
    id: 'ext_whistleblower_chain_2',
    tier: 'crisis',
    title: 'CRISIS ENCADENADA: Demanda por revelación de secretos',
    description:
      'El Ministerio afectado presenta querella exprés acusando a tu dirección de receptación de documentos reservados.',
    minAct: 1,
    tags: ['crisis', 'chain'],
    weight: 1,
    cooldownDays: 999,
    unique: true,
    timerSeconds: 15,
    options: [
      {
        id: 'chain2_press_shield',
        label: 'Canalizar defensa con consorcio de prensa libre',
        summary: '-12 CP · +1.6% voto · -8 Alerta',
        costCp: 12,
        effects: { voteDelta: 1.6, alertDelta: -8 },
      },
      {
        id: 'chain2_parliament_immunity',
        label: 'Convertir el proceso en moción de censura mediática',
        summary: '+2.4% voto · +10% Cohesión · +10 Alerta',
        effects: { voteDelta: 2.4, cohesionDelta: 10, alertDelta: 10 },
      },
      {
        id: 'chain2_retreat',
        label: 'Desvincular al partido del filtrador',
        summary: '-10 Sospecha · -12% Cohesión · -1.0% voto',
        effects: { suspicionDelta: -10, cohesionDelta: -12, voteDelta: -1.0 },
      },
    ],
  },
  {
    id: 'ext_border_migration_pact',
    tier: 'medium',
    title: 'Crisis de saturación en frontera y centros de acogida',
    description:
      'La llegada simultánea de solicitantes de asilo coloca el debate migratorio y laboral en el centro de todas las tertulias.',
    minAct: 1,
    tags: ['sovereignty', 'social'],
    weight: 9,
    cooldownDays: 45,
    options: [
      {
        id: 'border_strict_control',
        label: 'Control estricto, cuotas vinculadas a empleo y retorno',
        summary: '+2.4% voto · Soberanía +14 · Social +8',
        effects: {
          voteDelta: 2.4,
          ideologyShift: { sovereignty: 14, social: 8 },
        },
      },
      {
        id: 'border_regularize_rights',
        label: 'Regularización ágil y reparto solidario municipal',
        summary: '+2.1% voto · Social -12 · Soberanía -10 · +5 Alerta',
        effects: {
          voteDelta: 2.1,
          alertDelta: 5,
          ideologyShift: { social: -12, sovereignty: -10 },
        },
      },
      {
        id: 'border_eu_hubs',
        label: 'Exigir financiación supranacional y gestión tecnificada',
        summary: '+12 CP · -5 Alerta · Institucional +10',
        effects: {
          cpDelta: 12,
          alertDelta: -5,
          ideologyShift: { institutional: 10 },
        },
      },
    ],
  },
  {
    id: 'ext_cyber_blackout',
    tier: 'crisis',
    title: 'CRISIS: Ciberataque a red de pagos y telecomunicaciones',
    description:
      'Un fallo masivo deja sin datáfonos ni mensajería a millones de ciudadanos y dispara teorías sobre sabotaje estatal.',
    minAct: 1,
    tags: ['crisis', 'technology'],
    weight: 9,
    cooldownDays: 52,
    timerSeconds: 15,
    options: [
      {
        id: 'cyber_sovereign_cloud',
        label: 'Proponer nube soberana y reservas de efectivo',
        summary: '+2.2% voto · Tecnología +10 · Soberanía +8 · -10 CP',
        costCp: 10,
        effects: {
          voteDelta: 2.2,
          ideologyShift: { technology: 10, sovereignty: 8 },
        },
      },
      {
        id: 'cyber_analog_backup',
        label: 'Exigir derecho legal al pago en efectivo y red analógica',
        summary: '+2.0% voto · Tecnología -14 · +6% Cohesión',
        effects: {
          voteDelta: 2.0,
          cohesionDelta: 6,
          ideologyShift: { technology: -14 },
        },
      },
      {
        id: 'cyber_emergency_aid',
        label: 'Desplegar brigadas locales de asistencia vecinal',
        summary: '+1.6% voto · -8 Alerta · +8% Cohesión',
        effects: { voteDelta: 1.6, alertDelta: -8, cohesionDelta: 8 },
      },
    ],
  },
  {
    id: 'ext_pension_sustainability',
    tier: 'medium',
    title: 'Informe actuarial sobre déficit de pensiones',
    description:
      'El organismo fiscal advierte de un agujero creciente en la seguridad social y fuerza a todos los partidos a mojarse.',
    minAct: 1,
    tags: ['economy', 'demography'],
    weight: 9,
    cooldownDays: 46,
    options: [
      {
        id: 'pen_tax_wealth',
        label: 'Subir cotizaciones altas y blindar poder adquisitivo',
        summary: '+2.3% voto · Economía -12 · +5 Alerta',
        effects: {
          voteDelta: 2.3,
          alertDelta: 5,
          ideologyShift: { economic: -12 },
        },
      },
      {
        id: 'pen_private_pillars',
        label: 'Fomentar cuentas mixtas de capitalización individual',
        summary: '+14 CP · +1.7% voto · Economía +12',
        effects: {
          cpDelta: 14,
          voteDelta: 1.7,
          ideologyShift: { economic: 12 },
        },
      },
      {
        id: 'pen_natality_bonus',
        label: 'Pacto demográfico de conciliación y ayudas familiares',
        summary: '+1.9% voto · Social +8 · Ecología +4',
        effects: {
          voteDelta: 1.9,
          ideologyShift: { social: 8, ecology: 4 },
        },
      },
    ],
  },
  {
    id: 'ext_nuclear_vs_renewables',
    tier: 'medium',
    title: 'Subasta del mix energético nacional a 15 años',
    description:
      'Industria y transición ecológica chocan por el cierre o extensión de centrales nucleares y térmicas.',
    minAct: 1,
    tags: ['ecology', 'industry'],
    weight: 9,
    cooldownDays: 44,
    options: [
      {
        id: 'mix_100_green',
        label: 'Acelerar cierre fósil y macroinversión renovable',
        summary: '+2.0% voto · Ecología +16 · +5 Alerta industrial',
        effects: {
          voteDelta: 2.0,
          alertDelta: 5,
          ideologyShift: { ecology: 16 },
        },
      },
      {
        id: 'mix_nuclear_tech',
        label: 'Combinar reactores modulares con renovables',
        summary: '+1.8% voto · Tecnología +10 · Ecología +4 · Institucional +6',
        effects: {
          voteDelta: 1.8,
          ideologyShift: { technology: 10, ecology: 4, institutional: 6 },
        },
      },
      {
        id: 'mix_cheap_baseload',
        label: 'Priorizar energía barata para salvar fábricas locales',
        summary: '+12 CP · +2.1% voto · Ecología -14',
        effects: {
          cpDelta: 12,
          voteDelta: 2.1,
          ideologyShift: { ecology: -14 },
        },
      },
    ],
  },
  {
    id: 'ext_deepfake_scandal_4way',
    tier: 'crisis',
    title: 'CRISIS: Audio manipulado con IA de tu candidato',
    description:
      'Circula un corte de voz ultrarrealista atribuyéndote insultos hacia votantes de una región decisiva.',
    minAct: 1,
    tags: ['crisis', 'digital', 'media'],
    weight: 10,
    cooldownDays: 48,
    timerSeconds: 15,
    options: [
      {
        id: 'df_forensic_proof',
        label: 'Publicar análisis forense espectral en 2 horas',
        summary: '-12 CP · +1.8% voto · -8 Alerta',
        costCp: 12,
        effects: { voteDelta: 1.8, alertDelta: -8 },
      },
      {
        id: 'df_counter_meme',
        label: 'Ridiculizar la burda manipulación con campaña viral',
        summary: '+2.4% voto si funciona (35% riesgo)',
        riskPercent: 35,
        effects: { voteDelta: 2.4, cohesionDelta: 6 },
        failEffects: { voteDelta: -2.0, alertDelta: 10, cohesionDelta: -8 },
      },
      {
        id: 'df_ban_ai_ads',
        label: 'Liderar pacto urgente para etiquetar toda IA política',
        summary: '-10 Alerta · +1.2% voto · Tecnología -8 · Institucional +10',
        effects: {
          alertDelta: -10,
          voteDelta: 1.2,
          ideologyShift: { technology: -8, institutional: 10 },
        },
      },
    ],
  },

  // =========================================================
  // EVENTOS ESPECÍFICOS POR PAÍS (UE, EEUU y LATAM)
  // =========================================================
  {
    id: 'ext_es_territorial_model',
    tier: 'medium',
    title: 'España: Pulso sobre financiación autonómica y alquileres',
    description:
      'Las comunidades exigen un nuevo modelo de reparto fiscal mientras las áreas turísticas reclaman topar apartamentos.',
    minAct: 1,
    countries: ['es'],
    tags: ['country', 'es'],
    weight: 12,
    cooldownDays: 45,
    options: [
      {
        id: 'es_recentr',
        label: 'Proponer armonización fiscal y caja única nacional',
        summary: '+2.6% voto · Soberanía +14 · +5 Alerta periférica',
        effects: {
          voteDelta: 2.6,
          alertDelta: 5,
          ideologyShift: { sovereignty: 14 },
        },
      },
      {
        id: 'es_federal_concert',
        label: 'Defender federalismo asimétrico y pacto municipal',
        summary: '+2.4% voto · Soberanía -14 · Institucional -6',
        effects: {
          voteDelta: 2.4,
          ideologyShift: { sovereignty: -14, institutional: -6 },
        },
      },
      {
        id: 'es_tourism_cap',
        label: 'Moratoria turística y plan de vivienda pública',
        summary: '+2.2% voto urbano · Ecología +10 · Economía -8',
        effects: {
          voteDelta: 2.2,
          ideologyShift: { ecology: 10, economic: -8 },
        },
      },
    ],
  },
  {
    id: 'ext_us_electoral_college',
    tier: 'medium',
    title: 'EE. UU.: Batalla en estados bisagra y techo de deuda',
    description:
      'El Congreso bloquea el presupuesto federal y las cadenas por cable concentran toda la atención en seis Swing States.',
    minAct: 1,
    countries: ['us'],
    tags: ['country', 'us'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'us_rustbelt',
        label: 'Girar hacia reindustrialización del Rust Belt y aranceles',
        summary: '+2.8% voto · Soberanía +12 · Economía -8',
        effects: {
          voteDelta: 2.8,
          ideologyShift: { sovereignty: 12, economic: -8 },
        },
      },
      {
        id: 'us_sunbelt_tech',
        label: 'Prometer desregulación tech e inversión en el Sun Belt',
        summary: '+18 CP · +2.0% voto · Tecnología +14 · Economía +10',
        effects: {
          cpDelta: 18,
          voteDelta: 2.0,
          ideologyShift: { technology: 14, economic: 10 },
        },
      },
      {
        id: 'us_abolish_college',
        label: 'Campaña por voto popular directo y reforma sanitaria',
        summary: '+2.5% voto urbano · Institucional -12 · Social -10',
        effects: {
          voteDelta: 2.5,
          ideologyShift: { institutional: -12, social: -10 },
        },
      },
    ],
  },
  {
    id: 'ext_fr_pension_493',
    tier: 'medium',
    title: 'Francia: Uso del decreto 49.3 y protestas en las plazas',
    description:
      'El Elíseo sortea el voto de la Asamblea Nacional y desata movilizaciones masivas en París, Lyon y Marsella.',
    minAct: 1,
    countries: ['fr'],
    tags: ['country', 'fr'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'fr_ric_referendum',
        label: 'Exigir Referéndum de Iniciativa Ciudadana y VI República',
        summary: '+2.8% voto · Institucional -16 · +6 Alerta',
        effects: {
          voteDelta: 2.8,
          alertDelta: 6,
          ideologyShift: { institutional: -16 },
        },
      },
      {
        id: 'fr_nuclear_sovereignty',
        label: 'Pacto de reindustrialización nuclear y poder adquisitivo',
        summary: '+2.2% voto · Soberanía +10 · Tecnología +8',
        effects: {
          voteDelta: 2.2,
          ideologyShift: { sovereignty: 10, technology: 8 },
        },
      },
      {
        id: 'fr_fiscal_stability',
        label: 'Llamar a la responsabilidad presupuestaria europea',
        summary: '+14 CP · -8 Alerta · Economía +8 · Institucional +10',
        effects: {
          cpDelta: 14,
          alertDelta: -8,
          ideologyShift: { economic: 8, institutional: 10 },
        },
      },
    ],
  },
  {
    id: 'ext_de_energiewende',
    tier: 'medium',
    title: 'Alemania: Freno de la deuda y costes de la Energiewende',
    description:
      'La industria del Rin y Baviera reclama rebajas eléctricas mientras los Länder piden flexibilizar el Schuldenbremse.',
    minAct: 1,
    countries: ['de'],
    tags: ['country', 'de'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'de_reform_debt_brake',
        label: 'Reformar el freno de deuda para infraestructuras verdes',
        summary: '+2.4% voto · Economía -10 · Ecología +12',
        effects: {
          voteDelta: 2.4,
          ideologyShift: { economic: -10, ecology: 12 },
        },
      },
      {
        id: 'de_keep_ordoliberal',
        label: 'Blindar estabilidad fiscal y reducir burocracia industrial',
        summary: '+16 CP · +2.0% voto · Economía +12 · Ecología -8',
        effects: {
          cpDelta: 16,
          voteDelta: 2.0,
          ideologyShift: { economic: 12, ecology: -8 },
        },
      },
      {
        id: 'de_mittelstand_digital',
        label: 'Plan exprés de digitalización para el Mittelstand',
        summary: '+2.1% voto · Tecnología +14 · Institucional +6',
        effects: {
          voteDelta: 2.1,
          ideologyShift: { technology: 14, institutional: 6 },
        },
      },
    ],
  },
  {
    id: 'ext_it_north_south',
    tier: 'medium',
    title: 'Italia: Autonomía diferenciada entre Norte y Mezzogiorno',
    description:
      'Lombardía y Véneto presionan por retener recaudación mientras el Sur teme un recorte histórico en sanidad y ferrocarril.',
    minAct: 1,
    countries: ['it'],
    tags: ['country', 'it'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'it_south_cohesion',
        label: 'Defender fondo nacional de nivelación y empleo público',
        summary: '+2.5% voto · Economía -10 · Soberanía +8',
        effects: {
          voteDelta: 2.5,
          ideologyShift: { economic: -10, sovereignty: 8 },
        },
      },
      {
        id: 'it_fiscal_federal',
        label: 'Respaldar autonomía fiscal de las regiones productivas',
        summary: '+14 CP · +2.1% voto · Soberanía -12 · Economía +10',
        effects: {
          cpDelta: 14,
          voteDelta: 2.1,
          ideologyShift: { sovereignty: -12, economic: 10 },
        },
      },
      {
        id: 'it_eu_recovery_audit',
        label: 'Exigir gestión técnica transparente de fondos PNRR',
        summary: '-6 Alerta · +1.7% voto · Institucional +12',
        effects: {
          alertDelta: -6,
          voteDelta: 1.7,
          ideologyShift: { institutional: 12 },
        },
      },
    ],
  },
  {
    id: 'ext_br_amazon_mercosur',
    tier: 'medium',
    title: 'Brasil: Pacto de la Amazonia, agronegocio y reforma tributaria',
    description:
      'El Congreso debate simultáneamente metas de deforestación cero y simplificación del IVA entre estados.',
    minAct: 1,
    countries: ['br'],
    tags: ['country', 'br'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'br_bioeconomy',
        label: 'Impulsar bioeconomía amazónica y crédito verde',
        summary: '+2.5% voto · Ecología +16 · -4 Alerta internacional',
        effects: {
          voteDelta: 2.5,
          alertDelta: -4,
          ideologyShift: { ecology: 16 },
        },
      },
      {
        id: 'br_agro_export',
        label: 'Blindar competitividad agroindustrial y logística',
        summary: '+16 CP · +2.2% voto · Ecología -12 · Economía +10',
        effects: {
          cpDelta: 16,
          voteDelta: 2.2,
          ideologyShift: { ecology: -12, economic: 10 },
        },
      },
      {
        id: 'br_popular_credit',
        label: 'Priorizar exención fiscal en cesta básica y salario',
        summary: '+2.4% voto · +6% Cohesión · Economía -12',
        effects: {
          voteDelta: 2.4,
          cohesionDelta: 6,
          ideologyShift: { economic: -12 },
        },
      },
    ],
  },
  {
    id: 'ext_mx_nearshoring_security',
    tier: 'medium',
    title: 'México: Corredores de nearshoring y seguridad municipal',
    description:
      'La relocalización industrial hacia el norte y el Bajío abre la disputa sobre agua, energía y policía local.',
    minAct: 1,
    countries: ['mx'],
    tags: ['country', 'mx'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'mx_state_energy',
        label: 'Priorizar soberanía eléctrica y programas sociales directos',
        summary: '+2.6% voto · Soberanía +12 · Economía -10',
        effects: {
          voteDelta: 2.6,
          ideologyShift: { sovereignty: 12, economic: -10 },
        },
      },
      {
        id: 'mx_clean_nearshoring',
        label: 'Atraer manufactura tecnológica con garantías judiciales',
        summary: '+16 CP · +2.0% voto · Institucional +12 · Tecnología +10',
        effects: {
          cpDelta: 16,
          voteDelta: 2.0,
          ideologyShift: { institutional: 12, technology: 10 },
        },
      },
      {
        id: 'mx_municipal_guard',
        label: 'Fortalecer policías cívicas locales y presupuesto directo',
        summary: '+2.1% voto · Soberanía -8 · +5% Cohesión',
        effects: {
          voteDelta: 2.1,
          cohesionDelta: 5,
          ideologyShift: { sovereignty: -8 },
        },
      },
    ],
  },
  {
    id: 'ext_ar_inflation_shock',
    tier: 'medium',
    title: 'Argentina: Pulso cambiario, tarifas y pacto federal',
    description:
      'La volatilidad del tipo de cambio divide al país entre ajuste ortodoxo, retenciones agrarias y subsidios al transporte.',
    minAct: 1,
    countries: ['ar'],
    tags: ['country', 'ar'],
    weight: 12,
    cooldownDays: 44,
    options: [
      {
        id: 'ar_shock_fiscal',
        label: 'Proponer ancla fiscal estricta y apertura comercial',
        summary: '+16 CP · +2.4% voto · Economía +16 · +6 Alerta social',
        effects: {
          cpDelta: 16,
          voteDelta: 2.4,
          alertDelta: 6,
          ideologyShift: { economic: 16 },
        },
      },
      {
        id: 'ar_industrial_wage',
        label: 'Paritarias libres, crédito productivo y tarifa social',
        summary: '+2.5% voto · Economía -14 · Soberanía +8',
        effects: {
          voteDelta: 2.5,
          ideologyShift: { economic: -14, sovereignty: 8 },
        },
      },
      {
        id: 'ar_provincial_resources',
        label: 'Acuerdo con gobernadores por litio, gas y coparticipación',
        summary: '+2.1% voto · Soberanía -10 · +6% Cohesión',
        effects: {
          voteDelta: 2.1,
          cohesionDelta: 6,
          ideologyShift: { sovereignty: -10 },
        },
      },
    ],
  },
  {
    id: 'ext_pl_rule_of_law',
    tier: 'medium',
    title: 'Polonia: Reforma judicial y fondos de cohesión de Bruselas',
    description:
      'El choque sobre el Tribunal Constitucional condiciona miles de millones en inversiones ferroviarias y energéticas.',
    minAct: 1,
    countries: ['pl', 'hu', 'cz', 'ro'],
    tags: ['country', 'east_eu'],
    weight: 11,
    cooldownDays: 46,
    options: [
      {
        id: 'eeu_unlock_funds',
        label: 'Acordar homologación judicial y desbloquear fondos UE',
        summary: '+2.3% voto · Soberanía -12 · Institucional +12 · -6 Alerta',
        effects: {
          voteDelta: 2.3,
          alertDelta: -6,
          ideologyShift: { sovereignty: -12, institutional: 12 },
        },
      },
      {
        id: 'eeu_sovereign_veto',
        label: 'Rechazar tutelas externas y reforzar defensa nacional',
        summary: '+2.4% voto · Soberanía +16 · +6 Alerta',
        effects: {
          voteDelta: 2.4,
          alertDelta: 6,
          ideologyShift: { sovereignty: 16 },
        },
      },
      {
        id: 'eeu_digital_gov',
        label: 'Modernizar administración digital y energía nuclear civil',
        summary: '+14 CP · +1.8% voto · Tecnología +12',
        effects: {
          cpDelta: 14,
          voteDelta: 1.8,
          ideologyShift: { technology: 12 },
        },
      },
    ],
  },
  {
    id: 'ext_nordic_benelux_grid',
    tier: 'medium',
    title: 'Eje Norte-Atlántico: Impuesto digital y coste de vida',
    description:
      'Sindicatos, pymes y startups debaten cómo financiar el Estado del bienestar sin ahogar la competitividad tecnológica.',
    minAct: 1,
    countries: ['nl', 'be', 'ie', 'at', 'dk', 'se', 'fi'],
    tags: ['country', 'north_eu'],
    weight: 11,
    cooldownDays: 46,
    options: [
      {
        id: 'neu_welfare_green',
        label: 'Tasa climática a grandes corporaciones y transporte gratis',
        summary: '+2.3% voto · Ecología +14 · Economía -8',
        effects: {
          voteDelta: 2.3,
          ideologyShift: { ecology: 14, economic: -8 },
        },
      },
      {
        id: 'neu_innovation_hub',
        label: 'Atraer talento e inversión con marco fiscal ágil',
        summary: '+16 CP · +1.9% voto · Economía +12 · Tecnología +12',
        effects: {
          cpDelta: 16,
          voteDelta: 1.9,
          ideologyShift: { economic: 12, technology: 12 },
        },
      },
      {
        id: 'neu_civic_referendum',
        label: 'Consulta vinculante sobre servicios públicos municipales',
        summary: '+2.0% voto · Institucional -10 · +6% Cohesión',
        effects: {
          voteDelta: 2.0,
          cohesionDelta: 6,
          ideologyShift: { institutional: -10 },
        },
      },
    ],
  },
  {
    id: 'ext_south_eu_water_jobs',
    tier: 'medium',
    title: 'Europa Meridional: Estrés hídrico y empleo juvenil',
    description:
      'Las olas de calor y la precariedad estacional obligan a elegir entre inversión hidráulica, salarios mínimos o turismo de alto valor.',
    minAct: 1,
    countries: ['pt', 'gr'],
    tags: ['country', 'south_eu'],
    weight: 11,
    cooldownDays: 46,
    options: [
      {
        id: 'seu_water_green',
        label: 'Plan de desalación solar y protección de acuíferos',
        summary: '+2.4% voto · Ecología +14 · Tecnología +6',
        effects: {
          voteDelta: 2.4,
          ideologyShift: { ecology: 14, technology: 6 },
        },
      },
      {
        id: 'seu_youth_tax_break',
        label: 'Exención de IRPF joven y apoyo a autónomos',
        summary: '+14 CP · +2.1% voto · Economía +10',
        effects: {
          cpDelta: 14,
          voteDelta: 2.1,
          ideologyShift: { economic: 10 },
        },
      },
      {
        id: 'seu_wage_floor',
        label: 'Subida del salario mínimo y tope al alquiler turístico',
        summary: '+2.3% voto · Economía -10 · +5 Alerta',
        effects: {
          voteDelta: 2.3,
          alertDelta: 5,
          ideologyShift: { economic: -10 },
        },
      },
    ],
  },
  {
    id: 'ext_andes_social_pact',
    tier: 'medium',
    title: 'Eje Andino: Transición minera, agua y seguridad ciudadana',
    description:
      'Regiones mineras y grandes metrópolis chocan sobre regalías extractivas, reforma constitucional y patrullaje urbano.',
    minAct: 1,
    countries: ['co', 'cl', 'pe'],
    tags: ['country', 'andes'],
    weight: 11,
    cooldownDays: 46,
    options: [
      {
        id: 'and_green_royalties',
        label: 'Royalties mineros para transición hídrica y educación',
        summary: '+2.4% voto · Ecología +12 · Economía -8',
        effects: {
          voteDelta: 2.4,
          ideologyShift: { ecology: 12, economic: -8 },
        },
      },
      {
        id: 'and_investment_security',
        label: 'Estabilidad jurídica minera y mando unificado de seguridad',
        summary: '+16 CP · +2.1% voto · Social +8 · Institucional +10',
        effects: {
          cpDelta: 16,
          voteDelta: 2.1,
          ideologyShift: { social: 8, institutional: 10 },
        },
      },
      {
        id: 'and_constituent_cabildos',
        label: 'Cabildos regionales vinculantes sobre gasto local',
        summary: '+2.2% voto · Institucional -14 · Soberanía -8',
        effects: {
          voteDelta: 2.2,
          ideologyShift: { institutional: -14, sovereignty: -8 },
        },
      },
    ],
  },

  // =========================================================
  // EVENTOS MULTIRAMA & COYUNTURA AVANZADA ACTO I
  // =========================================================
  {
    id: 'ext_cultural_cancel_wave',
    tier: 'easy',
    title: 'Polémica cultural en prime time y redes',
    description:
      'Un festival subvencionado y una campaña institucional desatan una guerra cultural de 72 horas en todas las portadas.',
    minAct: 1,
    tags: ['social', 'culture'],
    weight: 9,
    cooldownDays: 40,
    options: [
      {
        id: 'cult_progressive',
        label: 'Defender diversidad cultural y ampliación de derechos',
        summary: '+2.0% voto · Social -12 · +4 Alerta',
        effects: {
          voteDelta: 2.0,
          alertDelta: 4,
          ideologyShift: { social: -12 },
        },
      },
      {
        id: 'cult_traditional',
        label: 'Reivindicar valores tradicionales y neutralidad institucional',
        summary: '+2.0% voto · Social +12 · +4 Alerta',
        effects: {
          voteDelta: 2.0,
          alertDelta: 4,
          ideologyShift: { social: 12 },
        },
      },
      {
        id: 'cult_dodge_material',
        label: 'Desviar el foco hacia salarios, precios y vivienda',
        summary: '+1.6% voto · -6 Alerta · +6% Cohesión',
        effects: { voteDelta: 1.6, alertDelta: -6, cohesionDelta: 6 },
      },
    ],
  },
  {
    id: 'ext_podcast_marathon',
    tier: 'easy',
    title: 'Invitación a circuito de pódcasts independientes',
    description:
      'Varios creadores de gran audiencia te ofrecen entrevistas largas sin guion ni pausas publicitarias.',
    minAct: 1,
    tags: ['media', 'digital'],
    weight: 9,
    cooldownDays: 38,
    options: [
      {
        id: 'pod_freestyle',
        label: 'Acudir sin asesores y debatir durante 3 horas',
        summary: '+2.6% voto si conecta (25% riesgo de patinazo)',
        riskPercent: 25,
        effects: { voteDelta: 2.6, cohesionDelta: 6, ideologyShift: { technology: 6 } },
        failEffects: { voteDelta: -1.2, alertDelta: 7, cohesionDelta: -6 },
      },
      {
        id: 'pod_policy_deck',
        label: 'Llevar dossier técnico con infografías verificables',
        summary: '+1.5% voto · +10 CP · Institucional +6',
        effects: { cpDelta: 10, voteDelta: 1.5, ideologyShift: { institutional: 6 } },
      },
      {
        id: 'pod_host_townhall',
        label: 'Convertir el formato en asamblea abierta con público',
        summary: '+1.8% voto · +7% Cohesión · Institucional -8',
        effects: { voteDelta: 1.8, cohesionDelta: 7, ideologyShift: { institutional: -8 } },
      },
    ],
  },
  {
    id: 'ext_small_business_revolt',
    tier: 'medium',
    title: 'Asociaciones de autónomos y pymes exigen alivio',
    description:
      'Comerciantes locales denuncian asfixia por cotizaciones, trámites digitales obligatorios y competencia de grandes plataformas.',
    minAct: 1,
    tags: ['economy', 'pymes'],
    weight: 9,
    cooldownDays: 44,
    options: [
      {
        id: 'pyme_flat_quota',
        label: 'Cuota progresiva real y simplificación de ventanilla única',
        summary: '+2.1% voto · Economía +6 · Institucional +6',
        effects: { voteDelta: 2.1, ideologyShift: { economic: 6, institutional: 6 } },
      },
      {
        id: 'pyme_digital_tax',
        label: 'Tasa a gigantes del comercio electrónico para financiar barrios',
        summary: '+2.3% voto · Economía -8 · Soberanía +8',
        effects: { voteDelta: 2.3, ideologyShift: { economic: -8, sovereignty: 8 } },
      },
      {
        id: 'pyme_paper_option',
        label: 'Eliminar trámites digitales obligatorios y tasas locales',
        summary: '+1.9% voto · Tecnología -10 · +10 CP',
        effects: { cpDelta: 10, voteDelta: 1.9, ideologyShift: { technology: -10 } },
      },
    ],
  },
  {
    id: 'ext_investigative_journalist',
    tier: 'crisis',
    title: 'CRISIS: Reportaje en profundidad sobre tu financiación',
    description:
      'Un equipo de periodismo de investigación prepara un especial dominical rastreando donantes y consultoras vinculadas.',
    minAct: 1,
    tags: ['crisis', 'suspicion'],
    weight: 10,
    cooldownDays: 50,
    timerSeconds: 15,
    triggerConditions: { minSuspicion: 38 },
    options: [
      {
        id: 'jour_open_books',
        label: 'Publicar auditoría completa voluntaria antes del cierre',
        summary: '-20 Sospecha · -16 CP · -6 Alerta · -5% Cohesión',
        costCp: 16,
        effects: { suspicionDelta: -20, alertDelta: -6, cohesionDelta: -5 },
      },
      {
        id: 'jour_legal_notice',
        label: 'Enviar burofax y exigir derecho de rectificación',
        summary: '-8 Sospecha · +10 Alerta · -10 CP',
        costCp: 10,
        effects: { suspicionDelta: -8, alertDelta: 10 },
      },
      {
        id: 'jour_counter_narrative',
        label: 'Publicar vínculos del grupo mediático con tus rivales',
        summary: '+2.0% voto · +12 Alerta · 40% riesgo de escalada judicial',
        riskPercent: 40,
        effects: { voteDelta: 2.0, alertDelta: 12, cohesionDelta: 6 },
        failEffects: { suspicionDelta: 18, alertDelta: 16, voteDelta: -1.6 },
      },
    ],
  },
  {
    id: 'ext_coalition_temptation',
    tier: 'medium',
    title: 'Oferta de entrada en gobierno de concentración',
    description:
      'Con más del 20% de intención de voto, un líder rival te tienta con dos ministerios menores para frenar tu ascenso.',
    minAct: 1,
    maxAct: 1,
    tags: ['alliance', 'strategy'],
    weight: 8,
    cooldownDays: 55,
    triggerConditions: { minVote: 20 },
    options: [
      {
        id: 'coal_reject_pure',
        label: 'Rechazar sillones y exigir el poder completo',
        summary: '+2.4% voto · +12% Cohesión · +7 Alerta',
        effects: { voteDelta: 2.4, cohesionDelta: 12, alertDelta: 7 },
      },
      {
        id: 'coal_negotiate_clean',
        label: 'Aceptar diálogo programático sin entrar en el gabinete',
        summary: '-12 Alerta · +16 CP · -4% Cohesión',
        effects: { alertDelta: -12, cpDelta: 16, cohesionDelta: -4 },
      },
      {
        id: 'coal_snap_conditions',
        label: 'Exigir reforma electoral proporcional como condición',
        summary: '+1.6% voto · Institucional -8 · -8 Alerta',
        effects: {
          voteDelta: 1.6,
          alertDelta: -8,
          ideologyShift: { institutional: -8 },
        },
      },
    ],
  },

  // =========================================================
  // EVENTOS MULTIRAMA ACTO II (HEGEMONÍA GLOBAL Y PARTIDO TOTAL)
  // =========================================================
  {
    id: 'ext_glob_brics_summit',
    tier: 'medium',
    title: 'Cumbre Ampliada del Sur Global sobre pagos alternativos',
    description:
      'Potencias emergentes evalúan sistemas de liquidación comercial fuera del dólar y del euro y buscan socios políticos estables.',
    minAct: 2,
    tags: ['global', 'finance'],
    weight: 10,
    cooldownDays: 45,
    options: [
      {
        id: 'glob_brics_join',
        label: 'Integrar al Partido Total en la cámara multilateral',
        summary: '+3.6% Influencia Global · -18 CP · +5% Cura Global',
        costCp: 18,
        effects: { voteDelta: 3.6, globalCureDelta: 5 },
      },
      {
        id: 'glob_brics_bridge',
        label: 'Actuar como bisagra pragmática con Occidente y Asia',
        summary: '+2.2% Influencia Global · +12 Estabilidad HQ · -6 Alerta',
        effects: { voteDelta: 2.2, hqStabilityDelta: 12, alertDelta: -6 },
      },
      {
        id: 'glob_brics_resources',
        label: 'Cerrar acuerdos bilaterales de energía y minerales',
        summary: '+26 CP · +1.8% Influencia Global · Ecología -8',
        effects: {
          cpDelta: 26,
          voteDelta: 1.8,
          ideologyShift: { ecology: -8 },
        },
      },
    ],
  },
  {
    id: 'ext_glob_un_digital_treaty',
    tier: 'medium',
    title: 'Tratado Mundial sobre Soberanía de Datos e IA',
    description:
      'La asamblea internacional vota reglas vinculantes sobre redes políticas transfronterizas que la Coalición quiere usar contra ti.',
    minAct: 2,
    tags: ['global', 'digital', 'cure'],
    weight: 10,
    cooldownDays: 46,
    options: [
      {
        id: 'un_tech_sabotage',
        label: 'Presentar enmiendas dilatorias con bloques aliados',
        summary: '-9% Cura Global · -16 CP · +5 Alerta',
        costCp: 16,
        effects: { globalCureDelta: -9, alertDelta: 5 },
      },
      {
        id: 'un_open_protocol',
        label: 'Apadrinar código abierto federado imposible de censurar',
        summary: '+2.8% Influencia Global · -6% Cura Global · Tecnología +10',
        effects: {
          voteDelta: 2.8,
          globalCureDelta: -6,
          ideologyShift: { technology: 10 },
        },
      },
      {
        id: 'un_sign_and_adapt',
        label: 'Firmar el marco común para ganar respetabilidad',
        summary: '-12 Alerta · +10 Estabilidad HQ · +4% Cura Global',
        effects: { alertDelta: -12, hqStabilityDelta: 10, globalCureDelta: 4 },
      },
    ],
  },
  {
    id: 'ext_glob_arctic_shipping',
    tier: 'easy',
    title: 'Apertura de rutas comerciales árticas y cables submarinos',
    description:
      'El deshielo estacional reconfigura el transporte entre Europa, Norteamérica y Asia Oriental.',
    minAct: 2,
    tags: ['global', 'trade'],
    weight: 8,
    cooldownDays: 50,
    options: [
      {
        id: 'arc_invest_ports',
        label: 'Financiar consorcios portuarios con partidos afines',
        summary: '+3.0% Influencia Global · -16 CP · Ecología -6',
        costCp: 16,
        effects: { voteDelta: 3.0, ideologyShift: { ecology: -6 } },
      },
      {
        id: 'arc_climate_treaty',
        label: 'Liderar moratoria ecológica para captar voto verde global',
        summary: '+2.4% Influencia Global · -5 Alerta · Ecología +12',
        effects: {
          voteDelta: 2.4,
          alertDelta: -5,
          ideologyShift: { ecology: 12 },
        },
      },
      {
        id: 'arc_data_cables',
        label: 'Asegurar soberanía de cables de fibra para el HQ',
        summary: '+12 Estabilidad HQ · +16 CP · Tecnología +8',
        effects: {
          hqStabilityDelta: 12,
          cpDelta: 16,
          ideologyShift: { technology: 8 },
        },
      },
    ],
  },
  {
    id: 'ext_glob_satellite_blackout',
    tier: 'crisis',
    title: 'CRISIS: Bloqueo de medios internacionales del Partido Total',
    description:
      'Consorcios satelitales y tiendas de aplicaciones retiran simultáneamente tus canales de difusión global.',
    minAct: 2,
    tags: ['crisis', 'global', 'media'],
    weight: 10,
    cooldownDays: 52,
    timerSeconds: 15,
    options: [
      {
        id: 'sat_mesh_launch',
        label: 'Activar red espejo descentralizada y emisoras locales',
        summary: '-20 CP · +2.6% Influencia Global · -6% Cura Global',
        costCp: 20,
        effects: { voteDelta: 2.6, globalCureDelta: -6 },
      },
      {
        id: 'sat_retaliate_hq',
        label: 'Aplicar reciprocidad regulatoria desde el país HQ',
        summary: '+1.8% Influencia Global · +12 Alerta · +8% Cohesión',
        effects: { voteDelta: 1.8, alertDelta: 12, cohesionDelta: 8 },
      },
      {
        id: 'sat_legal_arbitration',
        label: 'Litigar ante tribunales de comercio internacional',
        summary: '-12 Alerta · +8 Estabilidad HQ · -10 CP',
        costCp: 10,
        effects: { alertDelta: -12, hqStabilityDelta: 8 },
      },
    ],
  },
  {
    id: 'ext_glob_hq_brain_drain',
    tier: 'medium',
    title: 'Fuga de capital y talento técnico desde tu Cuartel General',
    description:
      'Empresas y profesionales jóvenes dudan de la estabilidad a largo plazo en tu HQ y trasladan sedes al exterior.',
    minAct: 2,
    tags: ['global', 'hq'],
    weight: 9,
    cooldownDays: 45,
    options: [
      {
        id: 'bd_tax_haven_hq',
        label: 'Crear zonas económicas especiales de baja tributación',
        summary: '+16 Estabilidad HQ · +18 CP · Economía +10',
        effects: {
          hqStabilityDelta: 16,
          cpDelta: 18,
          ideologyShift: { economic: 10 },
        },
      },
      {
        id: 'bd_civic_compact',
        label: 'Pacto salarial y becas de retorno en universidades del HQ',
        summary: '+14 Estabilidad HQ · +8% Cohesión · -14 CP',
        costCp: 14,
        effects: { hqStabilityDelta: 14, cohesionDelta: 8 },
      },
      {
        id: 'bd_exit_tax',
        label: 'Imponer tasa de salida patrimonial',
        summary: '+24 CP · -6 Estabilidad HQ · +10 Alerta',
        effects: { cpDelta: 24, hqStabilityDelta: -6, alertDelta: 10 },
      },
    ],
  },
  {
    id: 'ext_glob_climate_migration_fund',
    tier: 'medium',
    title: 'Fondo Global de Compensación Climática',
    description:
      'Las economías emergentes reclaman transferencias tecnológicas y financieras ante eventos extremos.',
    minAct: 2,
    tags: ['global', 'ecology'],
    weight: 8,
    cooldownDays: 48,
    options: [
      {
        id: 'cmf_lead_pact',
        label: 'Patrocinar el fondo con sello del Partido Total',
        summary: '+3.5% Influencia Global · -20 CP · Ecología +12',
        costCp: 20,
        effects: { voteDelta: 3.5, ideologyShift: { ecology: 12 } },
      },
      {
        id: 'cmf_tech_patents',
        label: 'Liberar patentes limpias a cambio de alianzas políticas',
        summary: '+2.8% Influencia Global · -7% Cura Global',
        effects: { voteDelta: 2.8, globalCureDelta: -7 },
      },
      {
        id: 'cmf_prioritize_hq',
        label: 'Reservar el presupuesto para diques y energía del HQ',
        summary: '+14 Estabilidad HQ · -1.0% Influencia Global',
        effects: { hqStabilityDelta: 14, voteDelta: -1.0 },
      },
    ],
  },
];
