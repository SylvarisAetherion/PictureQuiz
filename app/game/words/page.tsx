import { GameBoard } from "@/components/game/GameBoard";
export const metadata = { title: "Say the Word" };
export default function WordsPage() {
  return <GameBoard words />;
}
