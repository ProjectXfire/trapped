import type { BlockStatus } from "../../models/block";
import type { Player } from "../../models/player";
import styles from "./styles.module.css";

export type BlockHint = "move" | "dig" | "blocked";

interface Props {
  blockStatus: BlockStatus;
  onClick: (column: number, row: number) => void;
  players: Player[];
  position: [number, number];
  turn: number;
  hint: BlockHint;
  tone: 0 | 1;
  flashId?: number;
}

function Block({
  blockStatus,
  onClick,
  players,
  position,
  turn,
  hint,
  tone,
  flashId,
}: Props): React.ReactElement {
  const [column, row] = position;

  return (
    <li
      className={[
        styles.block,
        tone === 0 ? styles["block--light"] : styles["block--dark"],
        blockStatus === "removed" && styles["block--removed"],
        blockStatus === "occupied" && styles["block--occupied"],
        hint === "move" && styles["block--move"],
        hint === "dig" && styles["block--dig"],
        hint === "blocked" && styles["block--blocked"],
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onClick(column, row)}
    >
      <img className={styles.floor} src="/floor.jpg" alt="" />
      {blockStatus === "removed" && (
        <>
          <span className={styles.pit} />
          <img className={styles.hole} src="/hole.png" alt="" />
        </>
      )}
      {hint === "move" && <img className={styles.arrow} src="/arrow.gif" alt="" />}
      {flashId !== undefined && <span key={flashId} className={styles.ripple} />}
      {players.map((player) => {
        if (player.position !== `${column}:${row}`) return null;
        const isTurn = player.playerTurn === turn;
        return (
          <div
            className={`${styles.token} ${isTurn ? styles["token--active"] : ""}`}
            data-seat={player.playerTurn}
            key={player.name}
          >
            {player.status === "move" && isTurn && (
              <img className={styles.walking} src="/walking.gif" alt="" />
            )}
            {player.status === "add-hole" && isTurn && (
              <img className={styles.bomb} src="/bomb.png" alt="" />
            )}
            <img className={styles.avatar} src={player.avatar} alt={player.name} />
          </div>
        );
      })}
    </li>
  );
}
export default Block;
