import type { Topic } from "@/types";

export const TOPICS: Topic[] = [
  { id: "everyday", name: "Everyday life", nameIt: "Vita quotidiana", subtopics: ["routine", "time", "shopping"] },
  { id: "food", name: "Food and cooking", nameIt: "Cibo e cucina", subtopics: ["ingredients", "cooking", "restaurant"] },
  { id: "travel", name: "Travel and transportation", nameIt: "Viaggi e trasporti", subtopics: ["transport", "accommodation", "directions"] },
  { id: "family", name: "Family and relationships", nameIt: "Famiglia e relazioni", subtopics: ["family", "relationships"] },
  { id: "home", name: "Home and furniture", nameIt: "Casa e arredamento", subtopics: ["rooms", "furniture", "chores"] },
  { id: "education", name: "Education and university", nameIt: "Istruzione e università" },
  { id: "work", name: "Work and professions", nameIt: "Lavoro e professioni" },
  { id: "health", name: "Health and body", nameIt: "Salute e corpo", subtopics: ["body", "health"] },
  { id: "emotions", name: "Emotions and personality", nameIt: "Emozioni e personalità" },
  { id: "nature", name: "Nature and environment", nameIt: "Natura e ambiente", subtopics: ["weather", "landscape", "environment"] },
  { id: "technology", name: "Technology", nameIt: "Tecnologia" },
  { id: "culture", name: "Culture and society", nameIt: "Cultura e società" },
  { id: "politics", name: "Politics and economics", nameIt: "Politica ed economia" },
  { id: "art", name: "Art and literature", nameIt: "Arte e letteratura" },
  { id: "science", name: "Science", nameIt: "Scienza" },
  { id: "idioms", name: "Idiomatic expressions", nameIt: "Modi di dire" },
  { id: "expressions", name: "Common Italian expressions", nameIt: "Espressioni comuni" },
];

export const topicName = (id: string) => TOPICS.find((t) => t.id === id)?.name ?? id;
export const topicNameIt = (id: string) => TOPICS.find((t) => t.id === id)?.nameIt ?? id;
