import StocksList from '@/modules/common/stocks';
import { NextPageWithLayout } from '@/types';

const Page: NextPageWithLayout = () => <StocksList />;

Page.layoutType = 'dashboard';

export default Page;
