import "./ComingSoonPage.css"
import MainLayout from "../../components/layout/PageLayouts/MainLayout"
import { messages } from "../../utils/messages"

type ComingSoonPageProps = {
  title: string;
};

function ComingSoonPage({ title }: ComingSoonPageProps) {
  return (
    <MainLayout showAdvertisement={false}>
      <div className="coming-soon-page">
        <h1 className="coming-soon-page-title">{title}</h1>
        <p>{messages.COMING_SOON}</p>
      </div>
    </MainLayout>
  );
}

export default ComingSoonPage;
