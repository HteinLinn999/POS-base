import { AxiosError } from "axios";

export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

export const getApiErrorMessage=(error:unknown,fallback='တစ်ခုခု မှားယွင်းနေပါသည်။'):string=>{

if( typeof error ==='object' && error!==null){
    const axiosError = error as AxiosError<ApiErrorResponse>;
    const message = axiosError.response?.data?.message;

    if (Array.isArray(message)) return message.join(', ');
    if( typeof message=== 'string')  return message;
    if(axiosError.message) return axiosError.message;
}
    
return fallback;

}
