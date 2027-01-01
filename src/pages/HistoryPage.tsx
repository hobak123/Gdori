// 지난 모임까지 누가 무엇을 몇 잔 주문했는지 보는 호스트 화면
import HostLayout from "../components/HostLayout";
import Records from "../components/Records";

export default function HistoryPage() {
  return (
    <HostLayout title="기록">
      <Records canDelete />
    </HostLayout>
  );
}
