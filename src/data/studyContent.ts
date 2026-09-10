export interface ContentItem {text:string;moreInfo?:string;}
export interface StudyTopic {title:string;content:ContentItem[];}
export interface StudyCategory {id:string;name:string;topics:StudyTopic[];}
export { INSS_CORE_STUDY_CONTENT as STUDY_CONTENT } from './inssStudyContent';
