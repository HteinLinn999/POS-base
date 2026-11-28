import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-github2';

type GitHubProfileJson = {
  id: number;
  login: string;
  email: string | null;
  name: string | null;
  avatar_url: string;
};

type GitHubEmail = {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
};

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(config: ConfigService) {
    const clientID = config.get<string>('GITHUB_CLIENT_ID');
    const clientSecret = config.get<string>('GITHUB_CLIENT_SECRET');
    const callbackURL = config.get<string>('GITHUB_CALLBACK_URL');

    if (!clientID || !clientSecret || !callbackURL) {
      throw new Error(
        'GitHub OAuth configuration is missing. Check GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET and GITHUB_CALLBACK_URL.',
      );
    }

    super({
      clientID,
      clientSecret,
      callbackURL,
      scope: ['user:email'],
    });
  }

  /**
   * passport-github2 ၏ profile request ကို Node fetch နဲ့ အစားထိုးထားသည်။
   * Network reset/timeout ဖြစ်ပါက အကြိမ် ၂ ကြိမ် ပြန်စမ်းသည်။
   */
  userProfile(
    accessToken: string,
    done: (error?: Error | null, profile?: Profile) => void,
  ): void {
    void this.fetchGitHubProfile(accessToken)
      .then((profile) => done(null, profile as any))
      .catch((error: unknown) => {
        // Access token ကို log မလုပ်ပါနှင့်။
        const message =
          error instanceof Error ? error.message : 'Unknown GitHub API error';
        done(new Error(`GitHub profile request failed: ${message}`));
      });
  }

  private async fetchGitHubProfile(accessToken: string) {
    const profile = await this.fetchJsonWithRetry<GitHubProfileJson>(
      'https://api.github.com/user',
      accessToken,
    );

    if (!profile.id || !profile.login) {
      throw new Error('GitHub returned an incomplete user profile.');
    }

    let email = profile.email;

    if (!email) {
      const emails = await this.fetchJsonWithRetry<GitHubEmail[]>(
        'https://api.github.com/user/emails',
        accessToken,
      );

      email =
        emails.find((item) => item.primary && item.verified)?.email ?? null;
    }

    if (!email) {
      throw new UnauthorizedException(
        'GitHub account တွင် verified email မရှိပါ။ Verified email ထည့်ပြီး ပြန်စမ်းပါ။',
      );
    }

    return {
      provider: 'github',
      id: String(profile.id),
      username: profile.login,
      displayName: profile.name ?? profile.login,
      emails: [{ value: email.toLowerCase() }],
      photos: profile.avatar_url ? [{ value: profile.avatar_url }] : [],
      _json: profile,
      _raw: JSON.stringify(profile),
    };
  }

  private async fetchJsonWithRetry<T>(
    url: string,
    accessToken: string,
  ): Promise<T> {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8_000);

      try {
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'city-mart-pos',
          },
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`GitHub API returned HTTP ${response.status}`);
        }

        return (await response.json()) as T;
      } catch (error) {
        if (attempt === maxAttempts) {
          const reason =
            error instanceof Error ? error.message : 'Unknown network error';
          throw new Error(
            `GitHub API connection failed after ${maxAttempts} attempts: ${reason}`,
          );
        }

        // 500ms, 1000ms စောင့်ပြီး ပြန်စမ်းသည်။
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new Error('GitHub API request failed.');
  }

  async validate(
    accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ) {
    const email = profile.emails?.[0]?.value;

    if (!email) {
      throw new UnauthorizedException(
        'GitHub account မှ verified email မရရှိပါ။',
      );
    }

    const providerId = String(profile.id);

    return {
      email: email.toLowerCase(),
      username: profile.username || `github_${providerId}`,
      providerId,
      provider: 'GITHUB' as const,
    };
  }
}