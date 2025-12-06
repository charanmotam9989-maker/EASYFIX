/**
 * Auto-generated entity types
 * Contains all CMS collection interfaces in a single file 
 */

/**
 * Collection ID: customerreviews
 * Interface for CustomerReviews
 */
export interface CustomerReviews {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  reviewContent?: string;
  /** @wixFieldType number */
  rating?: number;
  /** @wixFieldType text */
  reviewerName?: string;
  /** @wixFieldType datetime */
  submissionDate?: Date | string;
  /** @wixFieldType boolean */
  isVerified?: boolean;
}


/**
 * Collection ID: servicebookings
 * Interface for ServiceBookings
 */
export interface ServiceBookings {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  serviceName?: string;
  /** @wixFieldType text */
  providerPhoneNumber?: string;
  /** @wixFieldType text */
  providerName?: string;
  /** @wixFieldType text */
  customerName?: string;
  /** @wixFieldType text */
  customerEmail?: string;
  /** @wixFieldType text */
  customerPhoneNumber?: string;
  /** @wixFieldType date */
  bookingDate?: Date | string;
  /** @wixFieldType time */
  bookingTime?: any;
  /** @wixFieldType text */
  serviceAddress?: string;
  /** @wixFieldType text */
  bookingStatus?: string;
  /** @wixFieldType number */
  totalPrice?: number;
}


/**
 * Collection ID: serviceproviders
 * Interface for ServiceProviders
 */
export interface ServiceProviders {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  providerName?: string;
  /** @wixFieldType text */
  servicesOffered?: string;
  /** @wixFieldType text */
  email?: string;
  /** @wixFieldType text */
  phoneNumber?: string;
  /** @wixFieldType image */
  profilePicture?: string;
  /** @wixFieldType text */
  bio?: string;
  /** @wixFieldType number */
  yearsOfExperience?: number;
  /** @wixFieldType boolean */
  isAvailable?: boolean;
  /** @wixFieldType boolean */
  isApproved?: boolean;
}


/**
 * Collection ID: services
 * Interface for Services
 */
export interface Services {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  serviceName?: string;
  /** @wixFieldType text */
  serviceType?: string;
  /** @wixFieldType text */
  summary?: string;
  /** @wixFieldType text */
  description?: string;
  /** @wixFieldType number */
  startingPrice?: number;
  /** @wixFieldType image */
  serviceImage?: string;
}


/**
 * Collection ID: providernotifications
 * Interface for ProviderNotifications
 */
export interface ProviderNotifications {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  providerId?: string;
  /** @wixFieldType text */
  bookingId?: string;
  /** @wixFieldType text */
  customerName?: string;
  /** @wixFieldType text */
  customerEmail?: string;
  /** @wixFieldType text */
  customerPhone?: string;
  /** @wixFieldType text */
  problemDescription?: string;
  /** @wixFieldType text */
  serviceAddress?: string;
  /** @wixFieldType text */
  readStatus?: string;
}


/**
 * Collection ID: memberproviderlinks
 * Interface for member -> provider mapping
 */
export interface MemberProviderLinks {
  _id: string;
  _createdDate?: Date;
  _updatedDate?: Date;
  /** @wixFieldType text */
  memberEmail?: string;
  /** @wixFieldType text */
  providerId?: string;
}
