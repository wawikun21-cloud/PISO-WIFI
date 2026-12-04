export function StatusPanel({ data }) {
  if (!data) {
    return <p>Nothing here.</p>
  }
  return (
    <ul className="space-y-2 pl-5">
      {data.map((item) => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  )
}

export default StatusPanel;