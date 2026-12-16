import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { ApiRoute, CityLocation } from './const';
import type { ApiComment, ApiOffer, Comment, Offer } from './types/types';
import { Token } from './utils';

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
const REQUEST_TIMEOUT = 5000;

const getAvatarUrl = (avatar: string): string => {
  if (/^https?:\/\//.test(avatar)) {
    return avatar;
  }

  if (avatar.startsWith('/')) {
    return `${BACKEND_URL}${avatar}`;
  }

  return `${BACKEND_URL}/upload/${avatar}`;
};

export const adaptOffer = (offer: ApiOffer): Offer => {
  const city = {
    name: offer.city,
    location: CityLocation[offer.city],
  };

  return {
    id: offer.id,
    date: offer.date,
    commentCount: offer.commentCount,
    title: offer.name,
    description: offer.description ?? '',
    city,
    previewImage: offer.preview,
    images: offer.photos ?? [offer.preview],
    isPremium: offer.isPremium,
    isFavorite: offer.isFavorite,
    rating: offer.rating,
    type: offer.type,
    bedrooms: offer.roomsCount ?? 1,
    maxAdults: offer.guestsCount ?? 1,
    price: offer.price,
    goods: offer.amenities ?? [],
    location: offer.location ?? city.location,
  };
};

export const adaptComment = (comment: ApiComment): Comment => ({
  id: comment.id,
  comment: comment.text,
  date: comment.date,
  rating: comment.rating,
  user: {
    name: comment.user.name,
    email: comment.user.email,
    avatarUrl: getAvatarUrl(comment.user.avatar),
    isPro: comment.user.type === 'pro',
  },
});

export const createAPI = (): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const token = Token.get();
      const isPublicAuthRequest = config.method?.toLowerCase() === 'post'
        && (config.url === ApiRoute.Login || config.url === ApiRoute.Register);

      if (token && !isPublicAuthRequest) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      toast.dismiss();
      const responseData = error.response?.data as { error?: string; message?: string } | undefined;
      toast.warn(responseData?.error || responseData?.message || error.message);

      return Promise.reject(error);
    }
  );

  return api;
};
