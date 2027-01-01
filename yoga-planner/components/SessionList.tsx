import { getPose, posePhoto } from "@/lib/data.ts";
import { holdLabel, type SessionItem } from "@/lib/engine.ts";

export function SessionList({ items }: { items: SessionItem[] }) {
  return (
    <ol className="list">
      {items.map((item, i) => {
        const pose = getPose(item.poseId);
        return (
          <li key={i}>
            <img src={posePhoto(pose.id)} alt="" loading="lazy" />
            <span>
              <b>{pose.name}</b>
              {item.insteadOf && <small>Instead of {getPose(item.insteadOf).name.toLowerCase()}</small>}
            </span>
            <span className="count">{holdLabel(item.seconds)}</span>
          </li>
        );
      })}
    </ol>
  );
}
