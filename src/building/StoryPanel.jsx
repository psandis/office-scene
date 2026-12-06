import { useEffect, useRef, useSyncExternalStore } from "react";
import useStore from "../store";
import { people } from "./brain/story";
import time from "./config/time.json";
import { formatClock, phaseOf } from "./world/timeOfDay";
import { timeStore } from "./world/timeStore";
import "./StoryPanel.css";

// The story as it goes: who is followed, whether bubbles show, and the chat of what is said and done.
// The clock of the world: the hour, the part of the day, pause, speed and a jump to any part of the day.
function Clock() {
  useSyncExternalStore(timeStore.subscribe, timeStore.version);
  const jumps = [["Morning", 6.5], ["Day", 12], ["Evening", 19.5], ["Night", 23.5]];
  return (
    <div className="story-clock">
      <div className="story-time">
        <b>{formatClock(timeStore.hour)}</b>
        <span>{phaseOf(timeStore.hour)}</span>
      </div>
      <div className="story-bar">
        <button className="story-chip" onClick={() => timeStore.togglePause()}>{timeStore.paused ? "Play" : "Pause"}</button>
        {time.speeds.map((speed) => (
          <button key={speed} className={`story-chip ${timeStore.speed === speed ? "on" : ""}`} onClick={() => timeStore.setSpeed(speed)}>{speed}x</button>
        ))}
      </div>
      <div className="story-bar">
        {jumps.map(([name, hour]) => <button key={name} className="story-chip" onClick={() => timeStore.set(hour)}>{name}</button>)}
      </div>
    </div>
  );
}

export default function StoryPanel() {
  const chat = useStore((s) => s.chat);
  const open = useStore((s) => s.chatOpen);
  const setOpen = useStore((s) => s.setChatOpen);
  const bubbles = useStore((s) => s.bubbles);
  const setBubbles = useStore((s) => s.setBubbles);
  const followId = useStore((s) => s.followId);
  const follow = useStore((s) => s.follow);
  const list = useRef(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [chat, open]);

  return (
    <aside className="story">
      <Clock />
      <div className="story-bar">
        <button className={`story-chip ${followId === null ? "on" : ""}`} onClick={() => follow(null)}>Free camera</button>
        {people.map((person) => (
          <button key={person.id} className={`story-chip ${followId === person.id ? "on" : ""}`} onClick={() => follow(person.id)}>{person.name}</button>
        ))}
      </div>
      <div className="story-bar">
        <button className={`story-chip ${bubbles ? "on" : ""}`} onClick={() => setBubbles(!bubbles)} aria-pressed={bubbles}>Bubbles {bubbles ? "on" : "off"}</button>
        <button className={`story-chip ${open ? "on" : ""}`} onClick={() => setOpen(!open)} aria-pressed={open}>Chat {open ? "on" : "off"}</button>
      </div>
      {open && (
        <ol className="story-log" ref={list}>
          {chat.length === 0 && <li className="story-empty">The day has not started yet.</li>}
          {chat.map((entry, i) => (
            <li key={`${entry.key}-${i}`} className={entry.kind === "say" ? "say" : "note"}>
              <time>{entry.time}</time>
              {entry.kind === "say" ? <span><b>{entry.name}</b> {entry.phone ? "(phone) " : ""}{entry.text}</span> : <span>{entry.text}</span>}
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
