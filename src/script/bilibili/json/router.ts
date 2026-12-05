import { matchPathSuffix, Router } from '@core/router';
import { setupI18n, setupArgument } from './middleware';
import {
    handleLayout,
    handleSplash,
    handleFeedIndex,
    handleFeedIndexStory,
    handleAccountMine,
    handleAccountMyInfo,
    handleLiveFeedInfo,
    handleLiveRoomInfo,
    handleLiveUserInfo,
} from './handler';

const router = new Router({
    matchPath: matchPathSuffix,
});

router.get('/show/tab/v2', setupI18n, handleLayout);
router.get(['/splash/list', '/splash/show', '/splash/event/list2'], handleSplash);
router.get('/feed/index', setupArgument, handleFeedIndex);
router.get('/feed/index/story', setupArgument, handleFeedIndexStory);
router.get(['/account/mine', '/account/mine/ipad'], setupArgument, setupI18n, handleAccountMine);
router.get('/account/myinfo', handleAccountMyInfo);
router.get('/index/feed', handleLiveFeedInfo);
router.get('/index/getInfoByRoom', handleLiveRoomInfo);
router.get('/index/getInfoByUser', handleLiveUserInfo);

export { router };
