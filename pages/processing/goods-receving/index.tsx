import GoodsReceiving from '@/modules/common/goods-receiving';
import { NextPageWithLayout } from '@/types';

const Page: NextPageWithLayout = () => <GoodsReceiving />;

Page.layoutType = 'dashboard';
export default Page;
