import homeData from './pages/home.json';
import portfolioData from './pages/portfolio.json';
import aboutData from './pages/about.json';
import blogData from './pages/blog.json';
import labsData from './pages/labs.json';
import jobOsData from './pages/job-os.json';
import wardrobeData from './pages/wardrobe.json';
import wmwData from './pages/wmw.json';
import courtBoardData from './pages/court-board.json';
import loginData from './pages/login.json';
import adminData from './pages/admin.json';
import footerData from './common/footer.json';
import navigationData from './common/navigation.json';
import siteData from './common/site.json';
import careerProfileData from './profile/career-profile.json';

import type {
  HomePageData,
  PortfolioPageData,
  AboutPageData,
  BlogPageData,
  LabsPageData,
  JobOsPageData,
  WardrobePageData,
  WmwPageData,
  CourtBoardPageData,
  LoginPageData,
  AdminPageData,
  CareerProfile,
  FooterData,
  NavigationData,
  SiteData,
} from './types';
import {
  assertValidAboutPage,
  assertValidAdminPage,
  assertValidBlogPage,
  assertValidCareerProfile,
  assertValidFooter,
  assertValidHomePage,
  assertValidJobOsPage,
  assertValidLabsPage,
  assertValidLoginPage,
  assertValidNavigation,
  assertValidPortfolioPage,
  assertValidSite,
  assertValidWardrobePage,
  assertValidWmwPage,
  assertValidCourtBoardPage,
  validateDataFile,
} from './validate';

validateDataFile('pages/home.json', homeData, assertValidHomePage);
validateDataFile('pages/portfolio.json', portfolioData, assertValidPortfolioPage);
validateDataFile('pages/about.json', aboutData, assertValidAboutPage);
validateDataFile('pages/blog.json', blogData, assertValidBlogPage);
validateDataFile('pages/labs.json', labsData, assertValidLabsPage);
validateDataFile('pages/job-os.json', jobOsData, assertValidJobOsPage);
validateDataFile('pages/wardrobe.json', wardrobeData, assertValidWardrobePage);
validateDataFile('pages/wmw.json', wmwData, assertValidWmwPage);
validateDataFile('pages/court-board.json', courtBoardData, assertValidCourtBoardPage);
validateDataFile('pages/login.json', loginData, assertValidLoginPage);
validateDataFile('pages/admin.json', adminData, assertValidAdminPage);
validateDataFile('common/footer.json', footerData, assertValidFooter);
validateDataFile('common/navigation.json', navigationData, assertValidNavigation);
validateDataFile('common/site.json', siteData, assertValidSite);
validateDataFile('profile/career-profile.json', careerProfileData, assertValidCareerProfile);

export const home = homeData as HomePageData;
export const portfolio = portfolioData as PortfolioPageData;
export const about = aboutData as AboutPageData;
export const blog = blogData as BlogPageData;
export const labs = labsData as LabsPageData;
export const jobOs = jobOsData as JobOsPageData;
export const wardrobe = wardrobeData as WardrobePageData;
export const wmw = wmwData as WmwPageData;
export const courtBoard = courtBoardData as CourtBoardPageData;
export const login = loginData as LoginPageData;
export const admin = adminData as AdminPageData;
export const careerProfile = careerProfileData as CareerProfile;

export { getHomeExperienceView, getAboutExperienceView } from './profile/experience-slices';
export { getAboutCertificationsView } from './profile/certifications-slices';
export { getAboutEducationView } from './profile/education-slices';
export { getAboutCareerViews } from './profile/about-career-slices';
export type {
  AboutCareerSeat,
  AboutCareerViews,
} from './profile/about-career-slices';

export const footer = footerData as FooterData;
export const navigation = navigationData as NavigationData;
export const site = siteData as SiteData;

export function getPageData(route: '/'): HomePageData;
export function getPageData(route: '/home'): HomePageData;
export function getPageData(route: '/about'): AboutPageData;
export function getPageData(route: '/blog'): BlogPageData;
export function getPageData(route: '/portfolio'): PortfolioPageData;
export function getPageData(route: '/labs'): LabsPageData;
export function getPageData(route: '/labs/job-os'): JobOsPageData;
export function getPageData(route: '/labs/wardrobe'): WardrobePageData;
export function getPageData(route: '/labs/wmw'): WmwPageData;
export function getPageData(route: '/labs/court-board'): CourtBoardPageData;
export function getPageData(route: '/login'): LoginPageData;
export function getPageData(route: '/admin'): AdminPageData;
export function getPageData(
  route: string,
):
  | HomePageData
  | AboutPageData
  | BlogPageData
  | PortfolioPageData
  | LabsPageData
  | JobOsPageData
  | WardrobePageData
  | WmwPageData
  | CourtBoardPageData
  | LoginPageData
  | AdminPageData
  | null;
export function getPageData(route: string) {
  switch (route) {
    case '/':
    case '/home':
      return home;
    case '/blog':
      return blog;
    case '/portfolio':
      return portfolio;
    case '/about':
      return about;
    case '/labs':
      return labs;
    case '/labs/job-os':
      return jobOs;
    case '/labs/wardrobe':
      return wardrobe;
    case '/labs/wmw':
      return wmw;
    case '/labs/court-board':
      return courtBoard;
    case '/login':
      return login;
    case '/admin':
      return admin;
    default:
      return null;
  }
}

export function getCommonData() {
  return {
    footer,
    navigation,
    site,
  };
}

export type * from './types';
