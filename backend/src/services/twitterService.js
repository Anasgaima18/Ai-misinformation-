const { TwitterApi } = require('twitter-api-v2');
const logger = require('../utils/logger');
const { formatTwitterHandle } = require('../utils/helpers');

// Initialize Twitter client
let twitterClient = null;

const initializeTwitterClient = () => {
  try {
    if (process.env.MOCK_TWITTER_API === 'true') {
      logger.info('Using mock Twitter API');
      return null;
    }

    const bearerToken = process.env.TWITTER_BEARER_TOKEN;
    
    if (!bearerToken) {
      logger.warn('Twitter Bearer Token not configured');
      return null;
    }

    twitterClient = new TwitterApi(bearerToken);
    logger.info('Twitter API client initialized');
    return twitterClient.readOnly;
  } catch (error) {
    logger.error('Twitter API initialization error:', error);
    return null;
  }
};

/**
 * Get user information by Twitter handle
 */
const getUserByHandle = async (handle) => {
  try {
    const client = twitterClient || initializeTwitterClient();
    
    if (!client) {
      return getMockUserData(handle);
    }

    const formattedHandle = formatTwitterHandle(handle).replace('@', '');
    
    const user = await client.v2.userByUsername(formattedHandle, {
      'user.fields': ['created_at', 'description', 'public_metrics', 'verified']
    });

    return {
      twitterUserId: user.data.id,
      displayName: user.data.name,
      bio: user.data.description || '',
      followerCount: user.data.public_metrics.followers_count,
      followingCount: user.data.public_metrics.following_count,
      accountCreationDate: user.data.created_at,
      verified: user.data.verified || false,
      profileImageUrl: user.data.profile_image_url,
    };
  } catch (error) {
    logger.error('Error fetching Twitter user:', error);
    return getMockUserData(handle);
  }
};

/**
 * Get tweets from a user
 */
const getUserTweets = async (userId, maxResults = 10) => {
  try {
    const client = twitterClient || initializeTwitterClient();
    
    if (!client) {
      return getMockTweets(userId, maxResults);
    }

    const tweets = await client.v2.userTimeline(userId, {
      max_results: maxResults,
      'tweet.fields': ['created_at', 'public_metrics', 'lang'],
    });

    return tweets.data.map(tweet => ({
      tweetId: tweet.id,
      content: tweet.text,
      timestamp: tweet.created_at,
      engagementMetrics: {
        retweets: tweet.public_metrics.retweet_count,
        likes: tweet.public_metrics.like_count,
        replies: tweet.public_metrics.reply_count,
      },
    }));
  } catch (error) {
    logger.error('Error fetching user tweets:', error);
    return getMockTweets(userId, maxResults);
  }
};

/**
 * Search tweets by keywords
 */
const searchTweets = async (query, maxResults = 10) => {
  try {
    const client = twitterClient || initializeTwitterClient();
    
    if (!client) {
      return getMockSearchResults(query, maxResults);
    }

    const tweets = await client.v2.search(query, {
      max_results: maxResults,
      'tweet.fields': ['created_at', 'author_id', 'public_metrics'],
    });

    return tweets.data.map(tweet => ({
      tweetId: tweet.id,
      content: tweet.text,
      authorId: tweet.author_id,
      timestamp: tweet.created_at,
      engagementMetrics: {
        retweets: tweet.public_metrics.retweet_count,
        likes: tweet.public_metrics.like_count,
        replies: tweet.public_metrics.reply_count,
      },
    }));
  } catch (error) {
    logger.error('Error searching tweets:', error);
    return getMockSearchResults(query, maxResults);
  }
};

/**
 * Get mock user data (for development/testing)
 */
const getMockUserData = (handle) => {
  return {
    twitterUserId: `mock_${Date.now()}`,
    displayName: handle.replace('@', ''),
    bio: 'Mock user account for testing',
    followerCount: Math.floor(Math.random() * 10000),
    followingCount: Math.floor(Math.random() * 1000),
    accountCreationDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
    verified: false,
    profileImageUrl: 'https://via.placeholder.com/150',
  };
};

/**
 * Get mock tweets (for development/testing)
 */
const getMockTweets = (userId, count) => {
  const mockTweets = [];
  
  for (let i = 0; i < count; i++) {
    mockTweets.push({
      tweetId: `mock_tweet_${Date.now()}_${i}`,
      content: `This is a mock tweet #${i} for testing purposes`,
      timestamp: new Date(Date.now() - i * 60 * 60 * 1000),
      engagementMetrics: {
        retweets: Math.floor(Math.random() * 100),
        likes: Math.floor(Math.random() * 500),
        replies: Math.floor(Math.random() * 50),
      },
    });
  }

  return mockTweets;
};

/**
 * Get mock search results
 */
const getMockSearchResults = (query, count) => {
  return getMockTweets(query, count);
};

module.exports = {
  initializeTwitterClient,
  getUserByHandle,
  getUserTweets,
  searchTweets,
};
