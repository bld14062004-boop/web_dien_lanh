export const STATUS_LABEL = { pending: 'Chờ xử lý', assigned: 'Đã phân công', done: 'Hoàn thành', cancelled: 'Đã hủy' };

export default function StatusTag({ status }) {
  return <span className={`tag ${status}`}>{STATUS_LABEL[status] || status}</span>;
}
