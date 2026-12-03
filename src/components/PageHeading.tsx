import Icon, { type IconName } from "@/components/Icon";
export default function PageHeading({ eyebrow, title, description, icon = "spark" }: { eyebrow: string; title: string; description: string; icon?: IconName }) {
  return <header className="page-heading intro"><span className="eyebrow"><Icon name={icon} className="size-4" />{eyebrow}</span><h1>{title}</h1><p>{description}</p></header>;
}
