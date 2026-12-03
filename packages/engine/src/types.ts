// src/types.ts

/** Игрок — либо человек, либо бот. ID уникален в рамках партии. */
export interface Player {
    id: string;
    name: string;
    /** Индекс цвета: 0..7 */
    colorIndex: number;
    /** true, если это бот */
    isBot: boolean;
    /** Профиль сложности бота (пока null) */
    botTier?: number | null;
}

/** Гекс на карте. q, r — осевые координаты (axial). */
export interface Hex {
    q: number;
    r: number;
    /** null = нейтральная (ничья) территория */
    ownerId: string | null;
    /** Сколько юнитов стоит на клетке. 0 — просто земля. */
    units: number;
    /**
     * Максимальная вместимость клетки.
     * В Antiyoy базово 1, но можно расширять (например, столицы).
     */
    capacity: number;
}

/** Всё состояние партии. Иммутабельно снаружи — меняем только через applyAction. */
export interface GameState {
    /** Версия правил — на будущее для миграций реплеев */
    schemaVersion: 1;
    /** Игроки в порядке хода */
    players: Player[];
    /** ID текущего игрока, чей ход */
    currentPlayerId: string;
    /** Карта: ключ — "q,r" */
    hexes: Record<string, Hex>;
    /** Сколько денег у каждого игрока. Ключ — playerId */
    money: Record<string, number>;
    /** Доход за ход. Ключ — playerId */
    income: Record<string, number>;
    /** Номер хода (растёт после полного круга) */
    turn: number;
    /** Победитель (если партия завершена) */
    winnerId: string | null;
    /** Причина завершения */
    endReason: 'conquest' | 'surrender' | 'draw' | null;
}

/** Действия игроков. Расширяемый union. */
export type GameAction =
    | { type: 'move'; from: { q: number; r: number }; to: { q: number; r: number } }
    | { type: 'build'; at: { q: number; r: number } }
    | { type: 'endTurn' }
    | { type: 'surrender' };

/** Результат попытки применить действие. */
export interface ApplyResult {
    ok: boolean;
    state: GameState;
    /** Причина отказа, если !ok */
    error?: string;
}