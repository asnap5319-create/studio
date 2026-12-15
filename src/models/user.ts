
export type UserProfile = {
  id: string;
  name: string;
  username: string;
  username_lowercase?: string;
  profileImageUrl: string;
  email: string;
  bio?: string;
  fcmToken?: string;
  updatedAt?: any;
  youtubeUrl?: string;
  instagramUrl?: string;
  // Instagram Connection Fields
  instagramConnected?: boolean;
  instagramUsername?: string;
  instagramFollowers?: number;
  // YouTube Data API Fields
  youtubeConnected?: boolean;
  youtubeChannelId?: string;
  youtubeChannelTitle?: string;
  youtubeStats?: {
    subscriberCount: string;
    viewCount: string;
    videoCount: string;
  };
  // Monetization & Wallet Fields
  totalEarningsUsd?: number;
  withdrawnAmountUsd?: number;
  upiId?: string;
  isMonetized?: boolean;
};
