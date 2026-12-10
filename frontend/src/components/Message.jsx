export default function Message({ msg }) {
  if (!msg) return null;
  return <div className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</div>;
}
