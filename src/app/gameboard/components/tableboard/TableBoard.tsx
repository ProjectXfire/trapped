import { useState } from "react";
import { getRandomNumber } from "@/shared/utils/random-number";
import { useTableBoard } from "../../states/useTableBoard";
import styles from "./styles.module.css";
import { ToastMessage } from "@/shared/components/messages";
import { hasChance } from "@/shared/utils/has-change";
import Block, { type BlockHint } from "../block/Block";

function TableBoard(): React.ReactElement {
  const table = useTableBoard((s) => s.tableboard);
  const maxHoleToRemove = useTableBoard((s) => s.maxHoleToRemove);
  const maxMovements = useTableBoard((s) => s.maxMovements);
  const emptyBlocksIndexes = useTableBoard((s) => s.emptyBlocksIndexes);
  const modifiers = useTableBoard((s) => s.modifiers);
  const columns = useTableBoard((s) => s.columns);
  const tableStatus = useTableBoard((s) => s.status);
  const players = useTableBoard((s) => s.players);
  const playerTurn = useTableBoard((s) => s.playerTurn);
  const setPosition = useTableBoard((s) => s.setPosition);
  const setStatusPlayer = useTableBoard((s) => s.setStatusPlayer);
  const setMaxHolesToPlayer = useTableBoard((s) => s.setMaxHolesToPlayer);
  const setMaxMovementsToPlayer = useTableBoard((s) => s.setMaxMovementsToPlayer);
  const setPlayerTurn = useTableBoard((s) => s.setPlayerTurn);
  const setAWinner = useTableBoard((s) => s.setAWinner);
  const setPlayerInfo = useTableBoard((s) => s.setPlayerInfo);
  const setHoleInBlock = useTableBoard((s) => s.setHoleInBlock);
  const [flashes, setFlashes] = useState<Record<string, number>>({});

  const activePlayer = players[playerTurn];
  const legalMoves = new Set(
    tableStatus === "playing" && activePlayer?.status === "move"
      ? activePlayer.posibleMovements.filter((pos) => {
          const [column, row] = pos.split(":").map(Number);
          return table[column]?.[row]?.status === "empty";
        })
      : []
  );

  const mark = (...cells: Array<[number, number]>): void => {
    const id = Date.now();
    setFlashes((current) => {
      const next = { ...current };
      cells.forEach(([column, row], index) => {
        next[`${column}:${row}`] = id + index;
      });
      return next;
    });
  };

  const hintFor = (column: number, row: number, status: string): BlockHint => {
    if (tableStatus !== "playing" || !activePlayer) return "blocked";
    if (activePlayer.status === "move") {
      return legalMoves.has(`${column}:${row}`) ? "move" : "blocked";
    }
    return status === "empty" ? "dig" : "blocked";
  };

  const handleBlock = (column: number, row: number): void => {
    if (tableStatus !== "playing") return;
    const activePlayer = players[playerTurn];
    if (activePlayer.status === "move") {
      const pos = `${column}:${row}`;
      const canMove = activePlayer.posibleMovements.includes(pos);
      const block = table[column][row];
      if (block.status !== "empty") {
        ToastMessage.error("Invalid move!!");
        return;
      }
      if (!canMove) {
        ToastMessage.error("Invalid move!!");
        return;
      }
      const movements = activePlayer.maxMovements - 1;
      if (movements > 0 && hasChance(30)) {
        setMaxMovementsToPlayer(activePlayer.name, movements);
        setPosition(activePlayer.name, { column, row });
        setPlayerInfo(activePlayer.name, { movements: activePlayer.movements + 1 });
        mark([column, row]);
        ToastMessage.success(`${activePlayer.name} has additional move`);
        return;
      }
      setStatusPlayer(activePlayer.name, "add-hole");
      setPosition(activePlayer.name, { column, row });
      setMaxMovementsToPlayer(activePlayer.name, maxMovements);
      setPlayerInfo(activePlayer.name, { movements: activePlayer.movements + 1 });
      mark([column, row]);
    }
    if (activePlayer.status === "add-hole") {
      if (table[column][row].status === "occupied") return;
      if (table[column][row].status === "removed") return;
      const holes = activePlayer.removeHolePerTurn - 1;
      if (holes > 0 && hasChance(30)) {
        setMaxHolesToPlayer(activePlayer.name, holes);
        setHoleInBlock(column, row);
        setPlayerInfo(activePlayer.name, { blocksRemoved: activePlayer.blocksRemoved + 1 });
        setAWinner();
        mark([column, row]);
        ToastMessage.success(`${activePlayer.name} can set additional hole`);
        return;
      }
      if (modifiers["random-hole"].isActive) {
        const randomNumber = getRandomNumber(emptyBlocksIndexes.length);
        const [c, r] = emptyBlocksIndexes[randomNumber].split(":").map((v) => Number(v));
        setHoleInBlock(c, r);
        mark([c, r], [column, row]);
      } else {
        mark([column, row]);
      }
      setHoleInBlock(column, row);
      setMaxHolesToPlayer(activePlayer.name, maxHoleToRemove);
      setStatusPlayer(activePlayer.name, "move");
      setPlayerInfo(activePlayer.name, { blocksRemoved: activePlayer.blocksRemoved + 1 });
      setPlayerTurn(activePlayer.playerTurn);
      setAWinner();
    }
  };

  return (
    <div className={styles.container}>
      {tableStatus === "playing" && activePlayer && (
        <div
          className={`${styles.phase} ${activePlayer.status === "add-hole" ? styles["phase--dig"] : ""}`}
        >
          <span className={styles.phase__dot} />
          <span className={styles.phase__name}>{activePlayer.name}</span>
          <span className={styles.phase__action}>
            {activePlayer.status === "move" ? "move to a lit tile" : "dig a hole"}
          </span>
        </div>
      )}
      {tableStatus !== "playing" && (
        <div className={styles["blocked-background"]}>
          <div className={styles["blocked-background__card"]}>
            <p className={styles["blocked-background__text"]}>Create a New Game</p>
            <p className={styles["blocked-background__hint"]}>The floor is waiting</p>
          </div>
        </div>
      )}
      <div className={styles["gameboard-container"]}>
        <div className={styles["gameboard-center"]}>
          <div className={styles.tray}>
            <ul
              className={styles.gameboard}
              style={{
                gridTemplateColumns: `repeat(${columns}, max-content)`,
                gridTemplateRows: `repeat(${columns}, max-content)`,
              }}
            >
            {table.map((rows, i) =>
              rows.map((block, k) => {
                const pos = `${i}:${k}`;
                return (
                  <Block
                    key={pos}
                    players={players}
                    blockStatus={block.status}
                    position={[i, k]}
                    onClick={handleBlock}
                    turn={playerTurn}
                    hint={hintFor(i, k, block.status)}
                    tone={((i + k) % 2) as 0 | 1}
                    flashId={flashes[pos]}
                  />
                );
              })
            )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
export default TableBoard;
