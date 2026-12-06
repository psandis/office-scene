import { useEffect, useRef } from "react";
import useStore from "../store";
import { people } from "./brain/story";
import "./StoryPanel.css";

// The story as it goes: who is followed, whether bubbles show, and the chat of what is said and done.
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
