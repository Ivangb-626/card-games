import { useState, type ReactNode } from 'react'
import { klondikeValidTargets, type KlondikePile, type KlondikePublicView } from '../domain/klondike'
import { POKER_SUITS, type PokerCard, type PokerSuit } from '../domain/pokerCards'
import { americanCardName, americanSuitName, AmericanCardFace, SUIT_GLYPHS } from './AmericanCard'
import type { Language } from './language'
import { CardBack } from './SpanishCard'

export const klondikeCopy = {
  es: { title: 'Solitario Klondike', stock: 'Mazo', waste: 'Descarte', foundation: (suit: string) => `Fundación de ${suit}`, column: (n: number) => `Columna ${n}`, emptyColumn: 'Columna vacía', draw: 'Robar', recycle: 'Dar la vuelta al descarte', undo: 'Deshacer', giveUp: 'Rendirse', hint: 'Pista', moves: (n: number) => `${n} jugadas`, onFoundations: (n: number) => `${n} de 52 en las fundaciones`, drawMode: (n: number) => n === 1 ? 'Robo de 1 carta' : 'Robo de 3 cartas', selected: (card: string) => `Seleccionada: ${card}. Toca el destino.`, pick: 'Toca una carta para moverla.', toFoundation: 'A la fundación', won: '¡Has ganado! Todas las cartas están en las fundaciones.', lost: 'Partida terminada sin completar las fundaciones.', share: 'Resultado', newGame: 'Otra partida', hiddenCard: 'carta tapada' },
  en: { title: 'Klondike Solitaire', stock: 'Stock', waste: 'Waste', foundation: (suit: string) => `${suit} foundation`, column: (n: number) => `Column ${n}`, emptyColumn: 'Empty column', draw: 'Draw', recycle: 'Turn the waste over', undo: 'Undo', giveUp: 'Give up', hint: 'Hint', moves: (n: number) => `${n} moves`, onFoundations: (n: number) => `${n} of 52 on the foundations`, drawMode: (n: number) => n === 1 ? 'Draw 1' : 'Draw 3', selected: (card: string) => `Selected: ${card}. Tap the destination.`, pick: 'Tap a card to move it.', toFoundation: 'To the foundation', won: 'You won! Every card is on the foundations.', lost: 'Game over without completing the foundations.', share: 'Result', newGame: 'Another game', hiddenCard: 'face-down card' },
  it: { title: 'Solitario Klondike', stock: 'Mazzo', waste: 'Scarti', foundation: (suit: string) => `Fondazione di ${suit}`, column: (n: number) => `Colonna ${n}`, emptyColumn: 'Colonna vuota', draw: 'Pesca', recycle: 'Gira gli scarti', undo: 'Annulla', giveUp: 'Arrenditi', hint: 'Suggerimento', moves: (n: number) => `${n} mosse`, onFoundations: (n: number) => `${n} su 52 nelle fondazioni`, drawMode: (n: number) => n === 1 ? 'Pesca da 1' : 'Pesca da 3', selected: (card: string) => `Selezionata: ${card}. Tocca la destinazione.`, pick: 'Tocca una carta per spostarla.', toFoundation: 'Alla fondazione', won: 'Hai vinto! Tutte le carte sono nelle fondazioni.', lost: 'Partita finita senza completare le fondazioni.', share: 'Risultato', newGame: 'Un’altra partita', hiddenCard: 'carta coperta' },
  eu: { title: 'Klondike solitarioa', stock: 'Mazoa', waste: 'Baztertuak', foundation: (suit: string) => `${suit} oinarria`, column: (n: number) => `${n}. zutabea`, emptyColumn: 'Zutabe hutsa', draw: 'Hartu', recycle: 'Itzuli baztertuak', undo: 'Desegin', giveUp: 'Amore eman', hint: 'Pista', moves: (n: number) => `${n} jokaldi`, onFoundations: (n: number) => `52tik ${n} oinarrietan`, drawMode: (n: number) => n === 1 ? '1 karta hartzea' : '3 karta hartzea', selected: (card: string) => `Hautatuta: ${card}. Ukitu helmuga.`, pick: 'Ukitu karta bat mugitzeko.', toFoundation: 'Oinarrira', won: 'Irabazi duzu! Karta guztiak oinarrietan daude.', lost: 'Partida amaitu da oinarriak osatu gabe.', share: 'Emaitza', newGame: 'Beste partida bat', hiddenCard: 'karta estalia' },
} as const

type Props = {
  view: KlondikePublicView
  language: Language
  pending?: boolean
  onDraw: () => void
  onMove: (from: string, to: string, count: number) => void
  onUndo: () => void
  onGiveUp: () => void
  label: string
  actions?: ReactNode
  top?: ReactNode
}

type Selection = { from: string; count: number; card: PokerCard }

export function KlondikeBoard({ view, language, pending = false, onDraw, onMove, onUndo, onGiveUp, label, actions, top }: Props) {
  const t = klondikeCopy[language]
  const [selected, setSelected] = useState<Selection | null>(null)
  const playing = view.phase === 'playing' && !pending
  // Con un único destino posible, mover directamente; con varios, seleccionar y resaltarlos para que la persona elija.
  const pickOrMove = (from: string, count: number, card: PokerCard) => {
    if (!playing) return
    if (selected && selected.from === from && selected.count === count) { setSelected(null); return }
    const targets = klondikeValidTargets(view, card, count, from as KlondikePile)
    if (targets.length === 1) { onMove(from, targets[0], count); setSelected(null); return }
    setSelected({ from, count, card })
  }
  const dropOn = (to: string) => {
    if (!selected || !playing) return false
    onMove(selected.from, to, selected.count)
    setSelected(null)
    return true
  }
  const sendToFoundation = (from: string, card: PokerCard) => { if (playing) { onMove(from, `f${card.suit}`, 1); setSelected(null) } }
  const Face = ({ card }: { card: PokerCard }) => <AmericanCardFace card={card} />
  const targets = new Set(selected ? klondikeValidTargets(view, selected.card, selected.count, selected.from as KlondikePile) : [])
  const isTarget = (pile: KlondikePile) => targets.has(pile)
  return <div className="digital-room-panel kl-board">
    <div className="brisca-head"><div><p className="eyebrow">{t.title} · {label}</p><h1>{view.phase === 'finished' ? (view.won ? t.won : t.lost) : t.onFoundations(view.onFoundations)}</h1></div></div>
    {top}
    <p className="brisca-note">{t.drawMode(view.draw)} · {t.moves(view.moves)}</p>
    <div className="kl-top">
      <button className="dc-card kl-card kl-slot" type="button" disabled={!playing || (view.stockCount === 0 && view.waste.length === 0)} aria-label={view.stockCount > 0 ? t.draw : t.recycle} onClick={() => { setSelected(null); onDraw() }}>{view.stockCount > 0 ? <CardBack /> : <span aria-hidden="true">↻</span>}</button>
      {/* Hasta 3 cartas del descarte visibles (robo de 3): solo la de arriba se puede jugar. */}
      <div className="kl-waste" aria-label={t.waste}>{view.waste.length > 0 ? view.waste.map((card, index) => {
        const isTop = index === view.waste.length - 1
        return isTop
          ? <button key={card.id} className={`dc-card pk-card kl-card${selected?.from === 'waste' ? ' is-selected' : ''}`} type="button" disabled={!playing} aria-label={americanCardName(card, language)} onClick={() => pickOrMove('waste', 1, card)} onDoubleClick={() => sendToFoundation('waste', card)}><Face card={card} /></button>
          : <span key={card.id} className="dc-card pk-card kl-card kl-waste-under" aria-hidden="true"><Face card={card} /></span>
      }) : <span className="kl-card kl-slot" aria-hidden="true" />}</div>
      <span className="kl-gap" aria-hidden="true" />
      {POKER_SUITS.map((suit: PokerSuit) => {
        const pile = view.foundations[suit]; const card = pile[pile.length - 1]
        const target: KlondikePile = `f${suit}`
        return <button key={suit} className={`dc-card pk-card kl-card kl-slot${selected?.from === target ? ' is-selected' : ''}${isTarget(target) ? ' is-target' : ''}`} type="button" disabled={!playing} aria-label={`${t.foundation(americanSuitName(suit, language))}${card ? `: ${americanCardName(card, language)}` : ''}`} onClick={() => { if (!dropOn(target) && card) pickOrMove(target, 1, card) }}>{card ? <Face card={card} /> : <span aria-hidden="true">{SUIT_GLYPHS[suit]}</span>}</button>
      })}
    </div>
    <div className="kl-columns">{view.tableau.map((column, index) => { const target: KlondikePile = `t${index}`; return <div key={index} className="kl-column" role="group" aria-label={t.column(index + 1)}>
      {column.length === 0 ? <button className={`kl-card kl-slot${isTarget(target) ? ' is-target' : ''}`} type="button" disabled={!playing || !selected} aria-label={`${t.column(index + 1)}: ${t.emptyColumn}`} onClick={() => dropOn(target)} /> : column.map((entry, row) => {
        const isTop = row === column.length - 1
        if (!entry.up || !entry.card) return <span key={row} className="dc-card kl-card kl-down" role="img" aria-label={t.hiddenCard}><CardBack /></span>
        const card = entry.card; const count = column.length - row
        const isSelected = selected?.from === target && selected.count >= count
        return <button key={card.id} className={`dc-card pk-card kl-card${isSelected ? ' is-selected' : ''}${isTop && isTarget(target) ? ' is-target' : ''}`} type="button" disabled={!playing} aria-label={americanCardName(card, language)} onClick={() => { if (!dropOn(target)) pickOrMove(target, count, card) }} onDoubleClick={() => { if (isTop) sendToFoundation(target, card) }}><Face card={card} /></button>
      })}
    </div> })}</div>
    {view.phase === 'playing' && <p className="dc-status" role="status">{selected ? t.selected(americanCardName(selected.card, language)) : t.pick}</p>}
    {view.phase === 'playing' && <div className="dc-actions">{selected && selected.count === 1 && <button className="button primary" type="button" disabled={!playing} onClick={() => sendToFoundation(selected.from, selected.card)}>{t.toFoundation}</button>}<button className="button secondary" type="button" disabled={!playing || view.undoCount === 0} onClick={() => { setSelected(null); onUndo() }}>{t.undo} ({view.undoCount})</button><button className="button secondary" type="button" disabled={!playing} onClick={() => { setSelected(null); onGiveUp() }}>{t.giveUp}</button></div>}
    {actions && <div className="dc-actions">{actions}</div>}
  </div>
}
