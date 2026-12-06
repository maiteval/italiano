import type { CEFR, PartOfSpeech, VocabWord } from "@/types";
import { slug } from "@/utils/text";

/**
 * Seed vocabulary — predominantly A2, with core A1 items and a few B1 stretch words.
 * Add words by appending calls inside a topic block; ids are derived from topic + lemma.
 */
function topic(topicId: string, sub?: string) {
  const id = (it: string) => `${topicId}-${slug(it)}`;
  return {
    /** noun: lemma without article */
    n: (it: string, article: string, gender: "m" | "f", plural: string, es: string, exIt: string, exEs: string, level: CEFR = "A2"): VocabWord => ({
      id: id(it), it, es, pos: "noun", topic: topicId, subtopic: sub, level, gender, article, plural, example: { it: exIt, es: exEs },
    }),
    /** verb: conjugation = present indicative */
    v: (it: string, es: string, conjugation: string, participle: string, auxiliary: "avere" | "essere" | "avere/essere", exIt: string, exEs: string, level: CEFR = "A2"): VocabWord => ({
      id: id(it), it, es, pos: "verb", topic: topicId, subtopic: sub, level, verb: { conjugation, participle, auxiliary }, example: { it: exIt, es: exEs },
    }),
    a: (it: string, es: string, forms: string, exIt: string, exEs: string, level: CEFR = "A2"): VocabWord => ({
      id: id(it), it, es, pos: "adj", topic: topicId, subtopic: sub, level, forms, example: { it: exIt, es: exEs },
    }),
    x: (pos: PartOfSpeech, it: string, es: string, exIt: string, exEs: string, level: CEFR = "A2"): VocabWord => ({
      id: id(it), it, es, pos, topic: topicId, subtopic: sub, level, example: { it: exIt, es: exEs },
    }),
  };
}

const everyday = topic("everyday");
const food = topic("food");
const travel = topic("travel");
const family = topic("family");
const home = topic("home");
const edu = topic("education");
const work = topic("work");
const health = topic("health");
const emo = topic("emotions");
const nat = topic("nature");
const tech = topic("technology");
const cult = topic("culture");
const pol = topic("politics");
const art = topic("art");
const sci = topic("science");
const idi = topic("idioms");
const exp = topic("expressions");

export const VOCABULARY: VocabWord[] = [
  // ---------------- Everyday life ----------------
  everyday.v("svegliarsi", "despertarse", "mi sveglio, ti svegli, si sveglia, ci svegliamo, vi svegliate, si svegliano", "svegliato", "essere", "Di solito mi sveglio alle sette.", "Normalmente me despierto a las siete.", "A1"),
  everyday.v("alzarsi", "levantarse", "mi alzo, ti alzi, si alza, ci alziamo, vi alzate, si alzano", "alzato", "essere", "La domenica mi alzo tardi.", "Los domingos me levanto tarde."),
  everyday.v("fare colazione", "desayunar", "faccio, fai, fa, facciamo, fate, fanno colazione", "fatto", "avere", "Faccio colazione al bar sotto casa.", "Desayuno en el bar debajo de casa."),
  everyday.n("appuntamento", "l'", "m", "gli appuntamenti", "la cita", "Ho un appuntamento dal dentista giovedì.", "Tengo una cita con el dentista el jueves."),
  everyday.n("abitudine", "l'", "f", "le abitudini", "la costumbre, el hábito", "Leggere prima di dormire è una buona abitudine.", "Leer antes de dormir es una buena costumbre."),
  everyday.x("adv", "di solito", "normalmente, por lo general", "Di solito pranzo verso l'una.", "Normalmente almuerzo hacia la una."),
  everyday.x("adv", "ogni tanto", "de vez en cuando", "Ogni tanto vado al cinema da solo.", "De vez en cuando voy al cine solo."),
  everyday.n("spesa", "la", "f", "le spese", "la compra (del supermercado)", "Il sabato mattina faccio la spesa al mercato.", "El sábado por la mañana hago la compra en el mercado."),
  everyday.n("scontrino", "lo", "m", "gli scontrini", "el ticket, el recibo", "Ricordati di prendere lo scontrino.", "Acuérdate de coger el ticket."),
  everyday.n("orario", "l'", "m", "gli orari", "el horario", "Qual è l'orario di apertura del negozio?", "¿Cuál es el horario de apertura de la tienda?"),
  everyday.v("riposarsi", "descansar", "mi riposo, ti riposi, si riposa, ci riposiamo, vi riposate, si riposano", "riposato", "essere", "Dopo il lavoro mi riposo un po' sul divano.", "Después del trabajo descanso un poco en el sofá."),
  everyday.x("adv", "spesso", "a menudo", "Spesso cammino fino all'ufficio.", "A menudo camino hasta la oficina.", "A1"),
  everyday.n("fine settimana", "il", "m", "i fine settimana", "el fin de semana", "Che cosa fai questo fine settimana?", "¿Qué haces este fin de semana?", "A1"),
  everyday.v("uscire", "salir", "esco, esci, esce, usciamo, uscite, escono", "uscito", "essere", "Stasera esco con alcuni amici.", "Esta noche salgo con algunos amigos.", "A1"),

  // ---------------- Food and cooking ----------------
  food.n("ricetta", "la", "f", "le ricette", "la receta", "Mia nonna ha una ricetta segreta per il ragù.", "Mi abuela tiene una receta secreta para el ragú."),
  food.v("cucinare", "cocinar", "cucino, cucini, cucina, cuciniamo, cucinate, cucinano", "cucinato", "avere", "Stasera cucino io: pasta al pomodoro.", "Esta noche cocino yo: pasta con tomate.", "A1"),
  food.v("assaggiare", "probar (comida)", "assaggio, assaggi, assaggia, assaggiamo, assaggiate, assaggiano", "assaggiato", "avere", "Vuoi assaggiare questo formaggio?", "¿Quieres probar este queso?"),
  food.n("pentola", "la", "f", "le pentole", "la olla", "Metti l'acqua nella pentola e accendi il fuoco.", "Pon el agua en la olla y enciende el fuego."),
  food.n("padella", "la", "f", "le padelle", "la sartén", "Scalda l'olio in una padella.", "Calienta el aceite en una sartén."),
  food.v("bollire", "hervir", "bollo, bolli, bolle, bolliamo, bollite, bollono", "bollito", "avere", "Quando l'acqua bolle, aggiungi il sale.", "Cuando el agua hierve, añade la sal."),
  food.n("aglio", "l'", "m", "gli agli", "el ajo", "Per questa salsa servono due spicchi d'aglio.", "Para esta salsa hacen falta dos dientes de ajo."),
  food.n("cipolla", "la", "f", "le cipolle", "la cebolla", "Taglia la cipolla a pezzetti.", "Corta la cebolla en trocitos."),
  food.a("saporito", "sabroso", "saporito, saporita, saporiti, saporite", "Questa zuppa è davvero saporita.", "Esta sopa está realmente sabrosa."),
  food.a("piccante", "picante", "piccante, piccanti", "In Calabria il cibo è spesso piccante.", "En Calabria la comida es a menudo picante."),
  food.n("conto", "il", "m", "i conti", "la cuenta", "Scusi, ci porta il conto, per favore?", "Disculpe, ¿nos trae la cuenta, por favor?", "A1"),
  food.n("antipasto", "l'", "m", "gli antipasti", "el entrante, el aperitivo", "Come antipasto prendiamo bruschette e salumi.", "De entrante tomamos bruschettas y embutidos."),
  food.n("contorno", "il", "m", "i contorni", "la guarnición", "Come contorno vorrei delle patate arrosto.", "De guarnición querría unas patatas asadas."),
  food.x("expr", "avere fame", "tener hambre", "Ho una fame da lupi!", "¡Tengo un hambre canina!", "A1"),
  food.n("cameriere", "il", "m", "i camerieri", "el camarero", "Il cameriere ci ha consigliato il pesce del giorno.", "El camarero nos recomendó el pescado del día."),

  // ---------------- Travel and transportation ----------------
  travel.n("biglietto", "il", "m", "i biglietti", "el billete, la entrada", "Ho comprato il biglietto del treno online.", "He comprado el billete de tren por internet.", "A1"),
  travel.n("binario", "il", "m", "i binari", "el andén, la vía", "Il treno per Firenze parte dal binario 5.", "El tren a Florencia sale de la vía 5."),
  travel.n("coincidenza", "la", "f", "le coincidenze", "el transbordo, la conexión", "Ho perso la coincidenza a Bologna.", "Perdí la conexión en Bolonia."),
  travel.n("ritardo", "il", "m", "i ritardi", "el retraso", "Il volo è in ritardo di un'ora.", "El vuelo lleva una hora de retraso."),
  travel.v("prenotare", "reservar", "prenoto, prenoti, prenota, prenotiamo, prenotate, prenotano", "prenotato", "avere", "Abbiamo prenotato una camera doppia.", "Hemos reservado una habitación doble."),
  travel.n("valigia", "la", "f", "le valigie", "la maleta", "Non ho ancora fatto la valigia.", "Todavía no he hecho la maleta."),
  travel.v("partire", "salir, partir (de viaje)", "parto, parti, parte, partiamo, partite, partono", "partito", "essere", "Partiamo per Napoli domani mattina.", "Salimos para Nápoles mañana por la mañana.", "A1"),
  travel.n("fermata", "la", "f", "le fermate", "la parada", "Scendo alla prossima fermata.", "Me bajo en la próxima parada."),
  travel.n("incrocio", "l'", "m", "gli incroci", "el cruce", "All'incrocio giri a sinistra.", "En el cruce gira a la izquierda."),
  travel.x("adv", "sempre dritto", "todo recto", "Vada sempre dritto per duecento metri.", "Siga todo recto doscientos metros."),
  travel.n("noleggio", "il", "m", "i noleggi", "el alquiler (de vehículos)", "Abbiamo preso una macchina a noleggio in Sicilia.", "Alquilamos un coche en Sicilia."),
  travel.n("soggiorno", "il", "m", "i soggiorni", "la estancia", "Il nostro soggiorno a Roma è durato una settimana.", "Nuestra estancia en Roma duró una semana."),
  travel.n("passaporto", "il", "m", "i passaporti", "el pasaporte", "Non dimenticare il passaporto!", "¡No olvides el pasaporte!", "A1"),
  travel.v("perdere", "perder", "perdo, perdi, perde, perdiamo, perdete, perdono", "perso", "avere", "Se non ci sbrighiamo, perdiamo l'autobus.", "Si no nos damos prisa, perdemos el autobús."),

  // ---------------- Family and relationships ----------------
  family.n("genitori", "i", "m", "i genitori", "los padres", "I miei genitori vivono in campagna.", "Mis padres viven en el campo.", "A1"),
  family.n("cugino", "il", "m", "i cugini", "el primo", "Mio cugino lavora a Milano.", "Mi primo trabaja en Milán.", "A1"),
  family.n("nipote", "il/la", "m", "i/le nipoti", "el sobrino / el nieto", "Mia nonna ha sei nipoti.", "Mi abuela tiene seis nietos."),
  family.n("suocera", "la", "f", "le suocere", "la suegra", "La mia suocera cucina benissimo.", "Mi suegra cocina muy bien."),
  family.v("sposarsi", "casarse", "mi sposo, ti sposi, si sposa, ci sposiamo, vi sposate, si sposano", "sposato", "essere", "Marco e Giulia si sposano a giugno.", "Marco y Giulia se casan en junio."),
  family.n("fidanzato", "il", "m", "i fidanzati", "el novio", "La mia fidanzata è di Torino.", "Mi novia es de Turín."),
  family.v("andare d'accordo", "llevarse bien", "vado, vai, va, andiamo, andate, vanno d'accordo", "andato", "essere", "Vado molto d'accordo con mia sorella.", "Me llevo muy bien con mi hermana."),
  family.v("litigare", "discutir, pelearse", "litigo, litighi, litiga, litighiamo, litigate, litigano", "litigato", "avere", "I bambini litigano sempre per il telecomando.", "Los niños siempre se pelean por el mando."),
  family.n("amicizia", "l'", "f", "le amicizie", "la amistad", "La nostra amicizia dura da vent'anni.", "Nuestra amistad dura desde hace veinte años."),
  family.a("single", "soltero/a", "invariabile", "Mio fratello è ancora single.", "Mi hermano sigue soltero."),
  family.v("crescere", "crecer, criar", "cresco, cresci, cresce, cresciamo, crescete, crescono", "cresciuto", "avere/essere", "Sono cresciuto in un piccolo paese.", "Crecí en un pueblo pequeño."),
  family.n("rapporto", "il", "m", "i rapporti", "la relación", "Ho un buon rapporto con i miei colleghi.", "Tengo una buena relación con mis compañeros."),

  // ---------------- Home and furniture ----------------
  home.n("appartamento", "l'", "m", "gli appartamenti", "el piso, el apartamento", "Abito in un appartamento al terzo piano.", "Vivo en un piso en la tercera planta.", "A1"),
  home.n("affitto", "l'", "m", "gli affitti", "el alquiler", "L'affitto in centro è molto caro.", "El alquiler en el centro es muy caro."),
  home.n("soggiorno", "il", "m", "i soggiorni", "el salón", "La sera guardiamo la TV in soggiorno.", "Por la noche vemos la tele en el salón."),
  home.n("camera da letto", "la", "f", "le camere da letto", "el dormitorio", "La camera da letto dà sul giardino.", "El dormitorio da al jardín."),
  home.n("divano", "il", "m", "i divani", "el sofá", "Il gatto dorme sempre sul divano.", "El gato siempre duerme en el sofá."),
  home.n("armadio", "l'", "m", "gli armadi", "el armario", "Ho messo i maglioni nell'armadio.", "He puesto los jerséis en el armario."),
  home.n("scaffale", "lo", "m", "gli scaffali", "la estantería", "I libri sono sullo scaffale in alto.", "Los libros están en la estantería de arriba."),
  home.n("lavatrice", "la", "f", "le lavatrici", "la lavadora", "La lavatrice si è rotta di nuovo.", "La lavadora se ha vuelto a romper."),
  home.v("pulire", "limpiar", "pulisco, pulisci, pulisce, puliamo, pulite, puliscono", "pulito", "avere", "Il sabato puliamo tutta la casa.", "Los sábados limpiamos toda la casa."),
  home.x("expr", "fare il bucato", "hacer la colada", "Devo fare il bucato, non ho più calzini puliti.", "Tengo que hacer la colada, ya no me quedan calcetines limpios."),
  home.n("trasloco", "il", "m", "i traslochi", "la mudanza", "Il trasloco è stato faticoso ma ora siamo felici.", "La mudanza fue agotadora, pero ahora estamos contentos."),
  home.n("vicino di casa", "il", "m", "i vicini di casa", "el vecino", "La mia vicina di casa mi innaffia le piante.", "Mi vecina me riega las plantas."),
  home.a("luminoso", "luminoso", "luminoso, luminosa, luminosi, luminose", "Cerchiamo una casa luminosa e silenziosa.", "Buscamos una casa luminosa y silenciosa."),

  // ---------------- Education and university ----------------
  edu.n("esame", "l'", "m", "gli esami", "el examen", "Domani ho l'esame di storia.", "Mañana tengo el examen de historia.", "A1"),
  edu.v("laurearsi", "licenciarse, graduarse", "mi laureo, ti laurei, si laurea, ci laureiamo, vi laureate, si laureano", "laureato", "essere", "Mi sono laureata in Economia nel 2020.", "Me licencié en Economía en 2020."),
  edu.n("lezione", "la", "f", "le lezioni", "la clase, la lección", "La lezione comincia alle nove in punto.", "La clase empieza a las nueve en punto.", "A1"),
  edu.n("compito", "il", "m", "i compiti", "la tarea, el deber", "Hai finito i compiti per domani?", "¿Has terminado los deberes para mañana?"),
  edu.n("voto", "il", "m", "i voti", "la nota", "Ho preso un bel voto all'esame orale.", "Saqué una buena nota en el examen oral."),
  edu.n("corso", "il", "m", "i corsi", "el curso", "Frequento un corso di italiano due volte alla settimana.", "Asisto a un curso de italiano dos veces por semana."),
  edu.n("borsa di studio", "la", "f", "le borse di studio", "la beca", "Ha vinto una borsa di studio per Bologna.", "Ganó una beca para Bolonia."),
  edu.v("ripassare", "repasar", "ripasso, ripassi, ripassa, ripassiamo, ripassate, ripassano", "ripassato", "avere", "Stasera ripasso i verbi irregolari.", "Esta noche repaso los verbos irregulares."),
  edu.n("aula", "l'", "f", "le aule", "el aula", "L'aula magna è al primo piano.", "El aula magna está en la primera planta."),
  edu.n("tesi", "la", "f", "le tesi", "la tesis, el TFG", "Sto scrivendo la tesi sul cinema italiano.", "Estoy escribiendo la tesis sobre el cine italiano."),
  edu.v("iscriversi", "inscribirse, matricularse", "mi iscrivo, ti iscrivi, si iscrive, ci iscriviamo, vi iscrivete, si iscrivono", "iscritto", "essere", "Mi sono iscritto a un corso di cucina.", "Me he inscrito en un curso de cocina."),
  edu.n("appunti", "gli", "m", "gli appunti", "los apuntes", "Mi presti i tuoi appunti di ieri?", "¿Me prestas tus apuntes de ayer?"),

  // ---------------- Work and professions ----------------
  work.n("colloquio", "il", "m", "i colloqui", "la entrevista (de trabajo)", "Ho un colloquio di lavoro lunedì.", "Tengo una entrevista de trabajo el lunes."),
  work.n("stipendio", "lo", "m", "gli stipendi", "el sueldo", "Lo stipendio arriva il 27 di ogni mese.", "El sueldo llega el 27 de cada mes."),
  work.n("collega", "il/la", "m", "i colleghi / le colleghe", "el/la compañero/a de trabajo", "La mia collega mi ha aiutato con il progetto.", "Mi compañera me ayudó con el proyecto."),
  work.n("capo", "il", "m", "i capi", "el jefe", "Il mio capo è molto esigente ma giusto.", "Mi jefe es muy exigente pero justo."),
  work.n("riunione", "la", "f", "le riunioni", "la reunión", "La riunione è stata spostata alle tre.", "La reunión se ha trasladado a las tres."),
  work.v("assumere", "contratar", "assumo, assumi, assume, assumiamo, assumete, assumono", "assunto", "avere", "L'azienda ha assunto dieci nuovi ingegneri.", "La empresa ha contratado a diez nuevos ingenieros.", "B1"),
  work.v("licenziarsi", "dimitir, renunciar", "mi licenzio, ti licenzi, si licenzia, ci licenziamo, vi licenziate, si licenziano", "licenziato", "essere", "Si è licenziata per aprire un ristorante.", "Dimitió para abrir un restaurante.", "B1"),
  work.n("ferie", "le", "f", "le ferie", "las vacaciones (laborales)", "Ad agosto vado in ferie per tre settimane.", "En agosto me voy de vacaciones tres semanas."),
  work.n("infermiere", "l'", "m", "gli infermieri", "el enfermero", "Mia sorella fa l'infermiera all'ospedale.", "Mi hermana es enfermera en el hospital."),
  work.n("avvocato", "l'", "m", "gli avvocati", "el abogado", "Ho bisogno di parlare con un avvocato.", "Necesito hablar con un abogado."),
  work.x("expr", "lavorare da casa", "teletrabajar", "Il venerdì lavoro da casa.", "Los viernes teletrabajo."),
  work.n("scadenza", "la", "f", "le scadenze", "el plazo, la fecha límite", "La scadenza del progetto è venerdì.", "El plazo del proyecto es el viernes."),
  work.n("curriculum", "il", "m", "i curriculum", "el currículum", "Ho mandato il curriculum a cinque aziende.", "He enviado el currículum a cinco empresas."),

  // ---------------- Health and body ----------------
  health.n("testa", "la", "f", "le teste", "la cabeza", "Ho mal di testa da stamattina.", "Me duele la cabeza desde esta mañana.", "A1"),
  health.n("schiena", "la", "f", "le schiene", "la espalda", "Dopo il trasloco mi fa male la schiena.", "Después de la mudanza me duele la espalda."),
  health.n("ginocchio", "il", "m", "le ginocchia", "la rodilla", "Mi sono fatto male al ginocchio giocando a calcio.", "Me hice daño en la rodilla jugando al fútbol."),
  health.n("febbre", "la", "f", "le febbri", "la fiebre", "Ho la febbre a trentotto.", "Tengo treinta y ocho de fiebre."),
  health.n("raffreddore", "il", "m", "i raffreddori", "el resfriado", "Ho preso il raffreddore sotto la pioggia.", "Cogí un resfriado bajo la lluvia."),
  health.n("ricetta medica", "la", "f", "le ricette mediche", "la receta médica", "Per questo farmaco serve la ricetta medica.", "Para este medicamento hace falta receta médica."),
  health.n("farmacia", "la", "f", "le farmacie", "la farmacia", "La farmacia di turno è aperta tutta la notte.", "La farmacia de guardia está abierta toda la noche.", "A1"),
  health.v("guarire", "curarse, sanar", "guarisco, guarisci, guarisce, guariamo, guarite, guariscono", "guarito", "essere", "Sono guarito in pochi giorni.", "Me curé en pocos días."),
  health.x("expr", "sentirsi male", "encontrarse mal", "Mi sento male, torno a casa.", "Me encuentro mal, vuelvo a casa."),
  health.n("pronto soccorso", "il", "m", "i pronto soccorso", "urgencias", "L'hanno portato al pronto soccorso.", "Lo llevaron a urgencias."),
  health.v("allenarsi", "entrenar", "mi alleno, ti alleni, si allena, ci alleniamo, vi allenate, si allenano", "allenato", "essere", "Mi alleno in palestra tre volte alla settimana.", "Entreno en el gimnasio tres veces por semana."),
  health.a("stanco", "cansado", "stanco, stanca, stanchi, stanche", "Sono stanca morta dopo il viaggio.", "Estoy muerta de cansancio tras el viaje.", "A1"),
  health.n("dieta", "la", "f", "le diete", "la dieta", "La dieta mediterranea è molto equilibrata.", "La dieta mediterránea es muy equilibrada."),

  // ---------------- Emotions and personality ----------------
  emo.a("allegro", "alegre", "allegro, allegra, allegri, allegre", "Luca è un ragazzo sempre allegro.", "Luca es un chico siempre alegre."),
  emo.a("timido", "tímido", "timido, timida, timidi, timide", "Da piccola ero molto timida.", "De pequeña era muy tímida."),
  emo.a("preoccupato", "preocupado", "preoccupato, preoccupata, preoccupati, preoccupate", "Sei preoccupato per l'esame?", "¿Estás preocupado por el examen?"),
  emo.a("arrabbiato", "enfadado", "arrabbiato, arrabbiata, arrabbiati, arrabbiate", "Perché sei arrabbiata con me?", "¿Por qué estás enfadada conmigo?"),
  emo.v("arrabbiarsi", "enfadarse", "mi arrabbio, ti arrabbi, si arrabbia, ci arrabbiamo, vi arrabbiate, si arrabbiano", "arrabbiato", "essere", "Mio padre si arrabbia quando arrivo tardi.", "Mi padre se enfada cuando llego tarde."),
  emo.a("orgoglioso", "orgulloso", "orgoglioso, orgogliosa, orgogliosi, orgogliose", "Sono orgogliosa dei miei progressi.", "Estoy orgullosa de mis progresos."),
  emo.n("nostalgia", "la", "f", "le nostalgie", "la nostalgia, la añoranza", "Ho nostalgia del mare.", "Echo de menos el mar."),
  emo.a("sensibile", "sensible", "sensibile, sensibili", "È una persona molto sensibile.", "Es una persona muy sensible.", "A2"),
  emo.a("testardo", "testarudo", "testardo, testarda, testardi, testarde", "Non cambia mai idea: è testardo come un mulo.", "Nunca cambia de idea: es terco como una mula."),
  emo.v("annoiarsi", "aburrirse", "mi annoio, ti annoi, si annoia, ci annoiamo, vi annoiate, si annoiano", "annoiato", "essere", "Ci siamo annoiati a quella festa.", "Nos aburrimos en esa fiesta."),
  emo.n("paura", "la", "f", "le paure", "el miedo", "Ho paura dei ragni.", "Me dan miedo las arañas.", "A1"),
  emo.a("deluso", "decepcionado", "deluso, delusa, delusi, deluse", "Sono rimasto deluso dal finale del film.", "Me quedé decepcionado con el final de la película."),
  emo.a("simpatico", "simpático, majo", "simpatico, simpatica, simpatici, simpatiche", "I tuoi amici sono molto simpatici.", "Tus amigos son muy simpáticos.", "A1"),

  // ---------------- Nature and environment ----------------
  nat.n("tempo", "il", "m", "i tempi", "el tiempo (clima)", "Che tempo fa oggi a Roma?", "¿Qué tiempo hace hoy en Roma?", "A1"),
  nat.v("piovere", "llover", "piove (impersonale)", "piovuto", "avere/essere", "Ieri è piovuto tutto il giorno.", "Ayer llovió todo el día.", "A1"),
  nat.n("nuvola", "la", "f", "le nuvole", "la nube", "Oggi il cielo è pieno di nuvole.", "Hoy el cielo está lleno de nubes."),
  nat.n("temporale", "il", "m", "i temporali", "la tormenta", "Stanotte c'è stato un forte temporale.", "Esta noche ha habido una fuerte tormenta."),
  nat.n("collina", "la", "f", "le colline", "la colina", "Le colline toscane sono famose in tutto il mondo.", "Las colinas toscanas son famosas en todo el mundo."),
  nat.n("bosco", "il", "m", "i boschi", "el bosque", "Domenica facciamo una passeggiata nel bosco.", "El domingo damos un paseo por el bosque."),
  nat.n("riva", "la", "f", "le rive", "la orilla", "Abbiamo cenato sulla riva del lago.", "Cenamos a la orilla del lago."),
  nat.n("inquinamento", "l'", "m", "gli inquinamenti", "la contaminación", "L'inquinamento dell'aria è un problema nelle grandi città.", "La contaminación del aire es un problema en las grandes ciudades."),
  nat.n("rifiuti", "i", "m", "i rifiuti", "los residuos, la basura", "In Italia si fa la raccolta differenziata dei rifiuti.", "En Italia se separan los residuos para reciclar."),
  nat.v("riciclare", "reciclar", "riciclo, ricicli, ricicla, ricicliamo, riciclate, riciclano", "riciclato", "avere", "Ricicliamo la plastica e il vetro.", "Reciclamos el plástico y el vidrio."),
  nat.n("cambiamento climatico", "il", "m", "i cambiamenti climatici", "el cambio climático", "Il cambiamento climatico preoccupa molti giovani.", "El cambio climático preocupa a muchos jóvenes.", "B1"),
  nat.v("risparmiare", "ahorrar", "risparmio, risparmi, risparmia, risparmiamo, risparmiate, risparmiano", "risparmiato", "avere", "Spegnere la luce aiuta a risparmiare energia.", "Apagar la luz ayuda a ahorrar energía."),
  nat.a("nuvoloso", "nublado", "nuvoloso, nuvolosa, nuvolosi, nuvolose", "Domani sarà nuvoloso al nord.", "Mañana estará nublado en el norte."),

  // ---------------- Technology ----------------
  tech.n("cellulare", "il", "m", "i cellulari", "el móvil", "Ho lasciato il cellulare in macchina.", "Me he dejado el móvil en el coche.", "A1"),
  tech.v("scaricare", "descargar", "scarico, scarichi, scarica, scarichiamo, scaricate, scaricano", "scaricato", "avere", "Ho scaricato un'app per imparare l'italiano.", "He descargado una app para aprender italiano."),
  tech.n("password", "la", "f", "le password", "la contraseña", "Non ricordo più la password dell'email.", "Ya no recuerdo la contraseña del correo."),
  tech.v("caricare", "cargar", "carico, carichi, carica, carichiamo, caricate, caricano", "caricato", "avere", "Devo caricare il telefono, è quasi scarico.", "Tengo que cargar el teléfono, está casi sin batería."),
  tech.n("schermo", "lo", "m", "gli schermi", "la pantalla", "Lo schermo del mio portatile è rotto.", "La pantalla de mi portátil está rota."),
  tech.n("portatile", "il", "m", "i portatili", "el portátil", "Lavoro sempre con il portatile.", "Siempre trabajo con el portátil."),
  tech.n("rete", "la", "f", "le reti", "la red", "Non c'è rete in montagna.", "No hay cobertura en la montaña."),
  tech.v("inviare", "enviar", "invio, invii, invia, inviamo, inviate, inviano", "inviato", "avere", "Ti invio il documento per email.", "Te envío el documento por correo."),
  tech.n("aggiornamento", "l'", "m", "gli aggiornamenti", "la actualización", "Il computer sta installando un aggiornamento.", "El ordenador está instalando una actualización."),
  tech.n("social", "i", "m", "i social", "las redes sociales", "Passo troppo tempo sui social.", "Paso demasiado tiempo en las redes sociales."),
  tech.n("intelligenza artificiale", "l'", "f", "le intelligenze artificiali", "la inteligencia artificial", "L'intelligenza artificiale cambia il modo di lavorare.", "La inteligencia artificial cambia la forma de trabajar.", "B1"),
  tech.v("cliccare", "hacer clic", "clicco, clicchi, clicca, clicchiamo, cliccate, cliccano", "cliccato", "avere", "Clicca qui per iscriverti.", "Haz clic aquí para inscribirte."),

  // ---------------- Culture and society ----------------
  cult.n("tradizione", "la", "f", "le tradizioni", "la tradición", "Il presepe è una tradizione natalizia italiana.", "El belén es una tradición navideña italiana."),
  cult.n("festa", "la", "f", "le feste", "la fiesta", "A Ferragosto c'è festa in tutto il paese.", "En Ferragosto hay fiesta en todo el pueblo.", "A1"),
  cult.n("dialetto", "il", "m", "i dialetti", "el dialecto", "Mio nonno parla solo in dialetto napoletano.", "Mi abuelo solo habla dialecto napolitano."),
  cult.n("usanza", "l'", "f", "le usanze", "la costumbre", "Fare la passeggiata la sera è un'usanza molto diffusa.", "Dar un paseo por la tarde es una costumbre muy extendida."),
  cult.n("piazza", "la", "f", "le piazze", "la plaza", "Ci vediamo in piazza alle otto.", "Nos vemos en la plaza a las ocho.", "A1"),
  cult.n("cittadino", "il", "m", "i cittadini", "el ciudadano", "I cittadini hanno votato per il nuovo sindaco.", "Los ciudadanos han votado al nuevo alcalde."),
  cult.n("volontariato", "il", "m", "i volontariati", "el voluntariado", "Faccio volontariato in una biblioteca di quartiere.", "Hago voluntariado en una biblioteca de barrio.", "B1"),
  cult.n("pregiudizio", "il", "m", "i pregiudizi", "el prejuicio", "Viaggiare aiuta a superare i pregiudizi.", "Viajar ayuda a superar los prejuicios.", "B1"),
  cult.n("sagra", "la", "f", "le sagre", "la fiesta gastronómica local", "In autunno andiamo alla sagra delle castagne.", "En otoño vamos a la fiesta de las castañas."),
  cult.n("patrono", "il", "m", "i patroni", "el patrón (santo)", "Il 24 giugno si festeggia il patrono di Firenze.", "El 24 de junio se celebra al patrón de Florencia."),
  cult.a("diffuso", "extendido, difundido", "diffuso, diffusa, diffusi, diffuse", "Il calcio è lo sport più diffuso in Italia.", "El fútbol es el deporte más extendido en Italia."),
  cult.n("immigrazione", "l'", "f", "le immigrazioni", "la inmigración", "L'immigrazione ha cambiato le città italiane.", "La inmigración ha cambiado las ciudades italianas.", "B1"),

  // ---------------- Politics and economics ----------------
  pol.n("governo", "il", "m", "i governi", "el gobierno", "Il governo ha approvato una nuova legge.", "El gobierno ha aprobado una nueva ley."),
  pol.n("legge", "la", "f", "le leggi", "la ley", "La legge è uguale per tutti.", "La ley es igual para todos."),
  pol.n("elezioni", "le", "f", "le elezioni", "las elecciones", "Le elezioni si terranno in primavera.", "Las elecciones se celebrarán en primavera."),
  pol.v("votare", "votar", "voto, voti, vota, votiamo, votate, votano", "votato", "avere", "Domenica andiamo a votare.", "El domingo vamos a votar."),
  pol.n("sindaco", "il", "m", "i sindaci", "el alcalde", "Il sindaco ha inaugurato il nuovo parco.", "El alcalde ha inaugurado el nuevo parque."),
  pol.n("tasse", "le", "f", "le tasse", "los impuestos", "Quest'anno le tasse sono aumentate.", "Este año los impuestos han subido."),
  pol.n("prezzo", "il", "m", "i prezzi", "el precio", "I prezzi della benzina sono saliti.", "Los precios de la gasolina han subido.", "A1"),
  pol.n("disoccupazione", "la", "f", "le disoccupazioni", "el desempleo", "La disoccupazione giovanile è ancora alta.", "El desempleo juvenil sigue siendo alto.", "B1"),
  pol.n("azienda", "l'", "f", "le aziende", "la empresa", "Lavoro in un'azienda di moda.", "Trabajo en una empresa de moda."),
  pol.n("crisi", "la", "f", "le crisi", "la crisis", "Molti negozi hanno chiuso durante la crisi.", "Muchas tiendas cerraron durante la crisis."),
  pol.n("sciopero", "lo", "m", "gli scioperi", "la huelga", "Domani c'è sciopero dei treni.", "Mañana hay huelga de trenes."),
  pol.n("diritto", "il", "m", "i diritti", "el derecho", "L'istruzione è un diritto di tutti.", "La educación es un derecho de todos.", "B1"),

  // ---------------- Art and literature ----------------
  art.n("romanzo", "il", "m", "i romanzi", "la novela", "Sto leggendo un romanzo di Natalia Ginzburg.", "Estoy leyendo una novela de Natalia Ginzburg."),
  art.n("racconto", "il", "m", "i racconti", "el relato, el cuento", "Questo libro raccoglie dieci racconti brevi.", "Este libro recoge diez relatos breves."),
  art.n("poesia", "la", "f", "le poesie", "la poesía, el poema", "A scuola abbiamo imparato una poesia a memoria.", "En el colegio aprendimos un poema de memoria."),
  art.n("scrittore", "lo", "m", "gli scrittori", "el escritor", "Italo Calvino è il mio scrittore preferito.", "Italo Calvino es mi escritor favorito."),
  art.n("quadro", "il", "m", "i quadri", "el cuadro", "Questo quadro è del Cinquecento.", "Este cuadro es del siglo XVI."),
  art.n("mostra", "la", "f", "le mostre", "la exposición", "Andiamo a vedere la mostra su Caravaggio?", "¿Vamos a ver la exposición sobre Caravaggio?"),
  art.n("personaggio", "il", "m", "i personaggi", "el personaje", "Il protagonista è un personaggio misterioso.", "El protagonista es un personaje misterioso."),
  art.n("trama", "la", "f", "le trame", "la trama, el argumento", "La trama del film è molto complicata.", "La trama de la película es muy complicada."),
  art.n("palcoscenico", "il", "m", "i palcoscenici", "el escenario", "Gli attori sono saliti sul palcoscenico.", "Los actores subieron al escenario.", "B1"),
  art.v("dipingere", "pintar", "dipingo, dipingi, dipinge, dipingiamo, dipingete, dipingono", "dipinto", "avere", "Mia zia dipinge paesaggi ad acquerello.", "Mi tía pinta paisajes en acuarela."),
  art.n("capolavoro", "il", "m", "i capolavori", "la obra maestra", "La Divina Commedia è un capolavoro.", "La Divina Comedia es una obra maestra."),
  art.n("biblioteca", "la", "f", "le biblioteche", "la biblioteca", "Studio in biblioteca perché c'è silenzio.", "Estudio en la biblioteca porque hay silencio.", "A1"),

  // ---------------- Science ----------------
  sci.n("ricerca", "la", "f", "le ricerche", "la investigación", "Lavora nella ricerca sul cancro.", "Trabaja en la investigación sobre el cáncer."),
  sci.n("scoperta", "la", "f", "le scoperte", "el descubrimiento", "È stata una scoperta importantissima.", "Fue un descubrimiento importantísimo."),
  sci.n("esperimento", "l'", "m", "gli esperimenti", "el experimento", "Abbiamo fatto un esperimento in laboratorio.", "Hicimos un experimento en el laboratorio."),
  sci.n("studio", "lo", "m", "gli studi", "el estudio", "Uno studio recente dimostra che dormire poco fa male.", "Un estudio reciente demuestra que dormir poco es perjudicial."),
  sci.v("dimostrare", "demostrar", "dimostro, dimostri, dimostra, dimostriamo, dimostrate, dimostrano", "dimostrato", "avere", "I dati dimostrano che la teoria è corretta.", "Los datos demuestran que la teoría es correcta."),
  sci.n("cervello", "il", "m", "i cervelli", "el cerebro", "Il cervello consuma molta energia.", "El cerebro consume mucha energía."),
  sci.n("pianeta", "il", "m", "i pianeti", "el planeta", "Marte è il pianeta rosso.", "Marte es el planeta rojo."),
  sci.n("ricercatore", "il", "m", "i ricercatori", "el investigador", "Molti ricercatori italiani lavorano all'estero.", "Muchos investigadores italianos trabajan en el extranjero."),
  sci.n("dato", "il", "m", "i dati", "el dato", "Questi dati non sono affidabili.", "Estos datos no son fiables."),
  sci.n("specie", "la", "f", "le specie", "la especie", "Questa specie di uccello è a rischio.", "Esta especie de pájaro está en peligro.", "B1"),
  sci.x("adv", "secondo", "según", "Secondo gli scienziati, il clima cambierà ancora.", "Según los científicos, el clima seguirá cambiando."),
  sci.a("scientifico", "científico", "scientifico, scientifica, scientifici, scientifiche", "Ho letto un articolo scientifico sul sonno.", "He leído un artículo científico sobre el sueño."),

  // ---------------- Idiomatic expressions ----------------
  idi.x("expr", "in bocca al lupo", "¡mucha suerte! (resp.: crepi!)", "Domani hai l'esame? In bocca al lupo! — Crepi!", "¿Mañana tienes el examen? ¡Mucha suerte! — ¡Gracias!"),
  idi.x("expr", "costare un occhio della testa", "costar un ojo de la cara", "Quella borsa costa un occhio della testa.", "Ese bolso cuesta un ojo de la cara."),
  idi.x("expr", "essere al verde", "estar sin blanca", "Fine mese e sono già al verde.", "Fin de mes y ya estoy sin blanca."),
  idi.x("expr", "non vedere l'ora", "estar deseando", "Non vedo l'ora di andare in vacanza!", "¡Estoy deseando irme de vacaciones!"),
  idi.x("expr", "avere le mani bucate", "ser un manirroto", "Marco ha le mani bucate: spende tutto subito.", "Marco es un manirroto: se lo gasta todo enseguida."),
  idi.x("expr", "prendere in giro", "tomar el pelo", "Mi stai prendendo in giro?", "¿Me estás tomando el pelo?"),
  idi.x("expr", "acqua in bocca", "¡ni una palabra!, guarda el secreto", "È una sorpresa per Anna: acqua in bocca!", "Es una sorpresa para Anna: ¡ni una palabra!"),
  idi.x("expr", "essere un pezzo di pane", "ser un trozo de pan", "Mio nonno è un pezzo di pane.", "Mi abuelo es un trozo de pan."),
  idi.x("expr", "fare due passi", "dar un paseíto", "Dopo cena facciamo due passi in centro.", "Después de cenar damos un paseíto por el centro."),
  idi.x("expr", "avere la testa fra le nuvole", "estar en las nubes", "Oggi hai proprio la testa fra le nuvole!", "¡Hoy estás en las nubes!"),
  idi.x("expr", "rompere il ghiaccio", "romper el hielo", "Una battuta ha rotto il ghiaccio.", "Un chiste rompió el hielo."),
  idi.x("expr", "a occhio e croce", "a ojo, más o menos", "A occhio e croce saranno cento persone.", "A ojo serán unas cien personas.", "B1"),

  // ---------------- Common expressions ----------------
  exp.x("expr", "magari", "ojalá / quizá", "Vieni al mare con noi? — Magari!", "¿Vienes a la playa con nosotros? — ¡Ojalá!"),
  exp.x("expr", "dai!", "¡venga!, ¡vamos!", "Dai, vieni anche tu!", "¡Venga, ven tú también!"),
  exp.x("expr", "boh", "ni idea", "Dov'è Paolo? — Boh, non lo so.", "¿Dónde está Paolo? — Ni idea, no lo sé."),
  exp.x("expr", "figurati", "no hay de qué / ¡qué va!", "Grazie mille! — Figurati!", "¡Muchas gracias! — ¡No hay de qué!"),
  exp.x("expr", "ci mancherebbe", "¡faltaría más!", "Posso usare il bagno? — Ci mancherebbe!", "¿Puedo usar el baño? — ¡Faltaría más!", "B1"),
  exp.x("expr", "che peccato", "qué pena", "Non puoi venire? Che peccato!", "¿No puedes venir? ¡Qué pena!", "A1"),
  exp.x("expr", "meno male", "menos mal", "Meno male che hai portato l'ombrello!", "¡Menos mal que has traído el paraguas!"),
  exp.x("expr", "non c'è problema", "no hay problema", "Puoi arrivare più tardi, non c'è problema.", "Puedes llegar más tarde, no hay problema.", "A1"),
  exp.x("expr", "va bene", "vale, de acuerdo", "Ci vediamo alle sei? — Va bene.", "¿Nos vemos a las seis? — Vale.", "A1"),
  exp.x("expr", "che ne dici?", "¿qué te parece?", "Che ne dici di una pizza stasera?", "¿Qué te parece una pizza esta noche?"),
  exp.x("expr", "insomma", "en fin, o sea", "Insomma, com'è andata la serata?", "En fin, ¿qué tal fue la noche?"),
  exp.x("expr", "allora", "entonces, pues", "Allora, cosa facciamo?", "Entonces, ¿qué hacemos?", "A1"),
  exp.x("expr", "mi raccomando", "por favor, no olvides (insistencia)", "Mi raccomando, chiamami quando arrivi!", "¡Por favor, llámame cuando llegues!"),
  exp.x("expr", "in effetti", "de hecho, la verdad es que", "In effetti hai ragione tu.", "La verdad es que tienes razón tú."),
];

// Guard against accidental duplicate ids when content is extended.
const seen = new Set<string>();
for (const w of VOCABULARY) {
  if (seen.has(w.id)) w.id = `${w.id}-${seen.size}`;
  seen.add(w.id);
}
