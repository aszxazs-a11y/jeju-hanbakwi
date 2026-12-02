// 지금 보이는 데이터가 서버(DB)에서 왔는지, 임시 데이터인지 알려 주는 한 줄.
// 서버가 꺼져 있어도 화면은 임시 데이터로 계속 보여 주되, 그 사실을 숨기지 않습니다.
type Props = { fromServer: boolean; error: string | null };

export function DataSourceNote({ fromServer, error }: Props) {
  return fromServer ? (
    <p className="text-xs text-secondary">● 서버(DB)에서 받은 데이터</p>
  ) : (
    <p className="text-xs text-secondary">● 임시 데이터로 보여 주는 중{error ? ` (${error})` : ""}</p>
  );
}
