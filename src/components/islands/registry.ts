import { SendToChat } from "@/components/activity/send-to-chat";
import { PostActions } from "@/components/activity/post-actions";
import { SocialFeed, StockFeed } from "@/components/social/social-feed";
import { NotificationsList } from "@/components/notifications/notifications-list";
import { NotificationsButton } from "@/components/layout/notifications-button";
import { ShareNews } from "@/components/news/share-news";
import { StockSearch } from "@/components/search/stock-search";
import { SectorStocks } from "@/components/search/sector-stocks";
import { Splash } from "@/components/auth/splash";
import { LoginForm } from "@/components/auth/login-form";
import { ResetPassword } from "@/components/auth/reset-password";
import { SignOut } from "@/components/auth/sign-out";
import { PriceChart } from "@/components/chart/price-chart";
import { ClubBackLink, ClubView } from "@/components/club/club-view";
import { TradeBar, WatchStar } from "@/components/stocks/stock-actions";
import { JoinClub, NewClubForm } from "@/components/club/club-forms";
import { PostDetail } from "@/components/social/post-detail";
import { FollowTicker } from "@/components/social/follow-ticker";
import { MyProfileLink } from "@/components/social/my-profile-link";
import { ComposePost } from "@/components/social/compose-post";
import { RedeemScreen } from "@/components/portfolio/redeem";
import { ProfileView } from "@/components/social/profile-view";
import { TotalRow } from "@/components/portfolio/total-card";
import { BookActivity, BookHoldings, ClubActions, ClubList, ClubTiles, LivePrices, WatchlistLive } from "@/components/portfolio/book-sections";
import { NewsArticle } from "@/components/news/news-article";
import { ChatLive } from "@/components/messages/chat-live";
import { ChatComposer } from "@/components/messages/chat-composer";
import { DeleteChat } from "@/components/messages/delete-chat";
import { ChatVote } from "@/components/messages/chat-vote";
import { InboxList } from "@/components/messages/inbox-list";
import { NewMessage } from "@/components/messages/new-message";
import { ProfileSettings, SecuritySettings } from "@/components/settings/account-settings";
import { BlockedPeople, ModReports } from "@/components/settings/safety-settings";
<<<<<<< HEAD
import { ModSignUps } from "@/components/settings/sign-ups";
=======
>>>>>>> origin/main
import { AwaySettings } from "@/components/settings/away-settings";
import { ProposalForm } from "@/components/proposals/proposal-form";
import { AllProposals, ClubProposals } from "@/components/proposals/club-proposals";
import { SettingsForm } from "@/components/settings/settings-form";
import { ChatRules } from "@/components/messages/chat-rules";
import { DescriptionSetting, LockedSettings, NameSetting } from "@/components/settings/locked-settings";

/**
 * Interactive pieces of a page. In the app they are normal client components;
 * the single-file mockup mounts the same components from data-island markers.
 */
<<<<<<< HEAD
export const islands = { SendToChat, PostActions, SocialFeed, StockFeed, NotificationsList, NotificationsButton, ShareNews, NewsArticle, StockSearch, SectorStocks, Splash, LoginForm, ResetPassword, SignOut, PriceChart, ClubView, ClubBackLink, TradeBar, WatchStar, NewClubForm, JoinClub, ComposePost, ProfileView, RedeemScreen, TotalRow, BookHoldings, BookActivity, ClubTiles, ClubList, ClubActions, WatchlistLive, LivePrices, ChatLive, ChatComposer, DeleteChat, ChatVote, InboxList, ProposalForm, ClubProposals, AllProposals, SettingsForm, ChatRules, LockedSettings, DescriptionSetting, NameSetting, NewMessage, ProfileSettings, SecuritySettings, BlockedPeople, ModReports, ModSignUps, AwaySettings, PostDetail, FollowTicker, MyProfileLink };
=======
export const islands = { SendToChat, PostActions, SocialFeed, StockFeed, NotificationsList, NotificationsButton, ShareNews, NewsArticle, StockSearch, SectorStocks, Splash, LoginForm, ResetPassword, SignOut, PriceChart, ClubView, ClubBackLink, TradeBar, WatchStar, NewClubForm, JoinClub, ComposePost, ProfileView, RedeemScreen, TotalRow, BookHoldings, BookActivity, ClubTiles, ClubList, ClubActions, WatchlistLive, LivePrices, ChatLive, ChatComposer, DeleteChat, ChatVote, InboxList, ProposalForm, ClubProposals, AllProposals, SettingsForm, ChatRules, LockedSettings, DescriptionSetting, NameSetting, NewMessage, ProfileSettings, SecuritySettings, BlockedPeople, ModReports, AwaySettings, PostDetail, FollowTicker, MyProfileLink };
>>>>>>> origin/main
export type IslandName = keyof typeof islands;
